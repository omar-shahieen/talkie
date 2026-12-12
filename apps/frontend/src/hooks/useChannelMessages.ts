import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@chakra-ui/react';
import { getChatSocket } from '../app/realtime';
import type { Message } from '../app/datamodels';
import {
  fetchMessagePage,
  fetchThreadMessages,
  normalizeMessage,
  toggleMessageReaction,
} from '../app/services/message.service';
import { acknowledgeChannel } from '../app/services/channel.service';
import { useSocketEvent } from './useSocketEvent';
import { useAuth } from './useAuth';

const time = (message: Message) => new Date(message.created_at).getTime();

/** Merges by id and keeps the list in oldest-first order. */
function merge(current: Message[], incoming: Message[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));
  return [...byId.values()].sort((a, b) => time(a) - time(b));
}

function setReaction(
  message: Message,
  userId: string,
  emoji: string,
  on: boolean,
): Message {
  const others = (message.reactions ?? []).filter(
    (reaction) => !(reaction.emoji === emoji && reaction.userId === userId),
  );
  return {
    ...message,
    reactions: on
      ? [
          ...others,
          {
            id: `${message.id}:${userId}:${emoji}`,
            messageId: message.id!,
            userId,
            emoji,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ]
      : others,
  };
}

export function useChannelMessages(serverId: string, channelId: string) {
  const user = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [loadingOlder, setLoadingOlder] = useState(false);

  const load = useCallback(async () => {
    try {
      const page = await fetchMessagePage(channelId);
      setMessages((old) => merge(old, page.items));
      setCursor((old) => old ?? page.nextCursor);
      setStatus('ready');
    } catch (error) {
      console.error('Error fetching messages:', error);
      setStatus('error');
    }
  }, [channelId]);

  const loadOlder = useCallback(async () => {
    if (!cursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await fetchMessagePage(channelId, cursor);
      setMessages((old) => merge(old, page.items));
      setCursor(page.nextCursor);
    } catch (error) {
      console.error('Error fetching older messages:', error);
    } finally {
      setLoadingOlder(false);
    }
  }, [channelId, cursor, loadingOlder]);

  /** Fetches replies that may be older than the loaded history. */
  const loadThread = useCallback(async (rootId: string) => {
    const thread = await fetchThreadMessages(rootId);
    setMessages((old) => merge(old, thread));
  }, []);

  useEffect(() => {
    const socket = getChatSocket();
    const join = () => socket?.emit('channel:join', { serverId, channelId });

    setStatus('loading');
    setMessages([]);
    setCursor(null);
    void load();

    if (socket?.connected) join();
    // After a reconnect, rejoin the room and pick up what was missed.
    const rejoin = () => {
      join();
      void load();
    };
    socket?.on('connect', rejoin);

    return () => {
      socket?.off('connect', rejoin);
      socket?.emit('channel:leave', { serverId, channelId });
    };
  }, [serverId, channelId, load]);

  // Mark the newest message as read.
  const latestId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (latestId && status === 'ready') {
      acknowledgeChannel(channelId, latestId).catch(() => {});
    }
  }, [channelId, latestId, status]);

  const here = (payload: any) =>
    (payload?.channelId ?? payload?.channel_id ?? channelId) === channelId;

  const add = useCallback((message: Message) => {
    setMessages((old) => merge(old, [message]));
  }, []);

  const remove = useCallback((id: string) => {
    setMessages((old) => old.filter((message) => message.id !== id));
  }, []);

  const update = useCallback((id: string, changes: Partial<Message>) => {
    setMessages((old) =>
      old.map((message) =>
        message.id === id ? { ...message, ...changes } : message,
      ),
    );
  }, []);

  useSocketEvent<any>(
    getChatSocket,
    'message:created',
    (payload) => {
      if (!here(payload)) return;
      // A message we sent ourselves is already present with its attachments.
      setMessages((old) =>
        old.some((message) => message.id === payload.id)
          ? old
          : merge(old, [normalizeMessage(payload)]),
      );
      // The event carries no reply or attachment details, so refresh from the api.
      void fetchMessagePage(channelId)
        .then((page) => setMessages((old) => merge(old, page.items)))
        .catch(() => {});
    },
    [channelId],
  );

  useSocketEvent<any>(
    getChatSocket,
    'message:updated',
    (payload) => {
      if (here(payload)) {
        update(payload.id, {
          text: payload.content,
          edited_at: payload.editedAt ?? new Date().toISOString(),
        });
      }
    },
    [channelId],
  );

  const onDeleted = (payload: any) => {
    if (here(payload)) remove(payload.id);
  };
  useSocketEvent<any>(getChatSocket, 'message:deleted', onDeleted, [channelId]);
  useSocketEvent<any>(getChatSocket, 'message:deletedForEveryone', onDeleted, [
    channelId,
  ]);

  const onReaction = (on: boolean) => (payload: any) => {
    if (!here(payload) || !payload?.userId) return;
    setMessages((old) =>
      old.map((message) =>
        message.id === payload.messageId
          ? setReaction(message, payload.userId, payload.emoji, on)
          : message,
      ),
    );
  };
  useSocketEvent<any>(getChatSocket, 'reaction:added', onReaction(true), [
    channelId,
  ]);
  useSocketEvent<any>(getChatSocket, 'reaction:removed', onReaction(false), [
    channelId,
  ]);

  const toggleReaction = useCallback(
    async (message: Message, emoji: string) => {
      const userId = user?.id;
      if (!userId) return;
      const had = (message.reactions ?? []).some(
        (reaction) => reaction.emoji === emoji && reaction.userId === userId,
      );
      const apply = (on: boolean) =>
        setMessages((old) =>
          old.map((item) =>
            item.id === message.id
              ? setReaction(item, userId, emoji, on)
              : item,
          ),
        );

      apply(!had);
      try {
        await toggleMessageReaction(message.id!, emoji, had);
      } catch {
        apply(had);
        toast({ title: 'Reaction failed', status: 'error', duration: 2500 });
      }
    },
    [user?.id, toast],
  );

  return {
    messages,
    status,
    hasOlder: Boolean(cursor),
    loadingOlder,
    reload: load,
    loadOlder,
    loadThread,
    add,
    remove,
    update,
    toggleReaction,
  };
}

export type ChannelMessages = ReturnType<typeof useChannelMessages>;
