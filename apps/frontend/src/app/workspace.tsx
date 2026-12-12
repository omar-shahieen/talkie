import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useParams } from 'react-router-dom';
import { getChatSocket } from './realtime';
import { fetchMyServers } from './services/server.service';
import { fetchVisibleChannelsByServer } from './services/channel.service';
import {
  fetchServerMembers,
  Member,
  PresenceStatus,
} from './services/member.service';
import { useAuth } from '../hooks/useAuth';

export type Server = {
  id: string;
  name?: string;
  ownerId?: string;
  icon?: string;
  isPublic?: boolean;
};

export type Channel = {
  id: string;
  name?: string;
  type?: string;
  hasUnread?: boolean;
};

type Workspace = {
  /** `null` while loading. */
  servers: Server[] | null;
  server: Server | null;
  /** `null` while loading. */
  channels: Channel[] | null;
  channel: Channel | null;
  members: Member[];
  myStatus: PresenceStatus;
  setMyStatus: (status: PresenceStatus) => void;
  reloadServers: () => Promise<Server[]>;
  reloadChannels: () => Promise<void>;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error('useWorkspace requires WorkspaceProvider');
  return value;
}

/** Text channels first, #general on top, the rest alphabetical. */
function sortChannels(list: Channel[]): Channel[] {
  const rank = (channel: Channel) =>
    (channel.type === 'SERVER_VOICE' ? 2 : 0) +
    (channel.name === 'general' ? 0 : 1);
  return [...list].sort(
    (a, b) => rank(a) - rank(b) || (a.name ?? '').localeCompare(b.name ?? ''),
  );
}

export function lastChannelKey(serverId: string) {
  return `last_channel:${serverId}`;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { serverId, channelId } = useParams<{
    serverId?: string;
    channelId?: string;
  }>();
  const user = useAuth();
  const userId = user?.id;

  const [servers, setServers] = useState<Server[] | null>(null);
  const [channelState, setChannelState] = useState<{
    serverId?: string;
    list: Channel[];
  } | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [myStatus, setStatus] = useState<PresenceStatus>('online');
  const channelIdRef = useRef(channelId);
  channelIdRef.current = channelId;

  const reloadServers = useCallback(async () => {
    if (!userId) return [];
    const list = await fetchMyServers(userId, { fresh: true }).catch(() => []);
    setServers(list);
    return list as Server[];
  }, [userId]);

  const reloadChannels = useCallback(async () => {
    if (!userId || !serverId) return;
    const list = await fetchVisibleChannelsByServer(serverId, userId, {
      fresh: true,
    }).catch(() => []);
    setChannelState({ serverId, list: sortChannels(list) });
  }, [serverId, userId]);

  const reloadMembers = useCallback(async () => {
    if (!serverId) return;
    const list = await fetchServerMembers(serverId).catch(() => []);
    setMembers(list);
    const me = list.find((member) => member.id === userId);
    if (me && me.status !== 'offline') setStatus(me.status);
  }, [serverId, userId]);

  useEffect(() => {
    void reloadServers();
  }, [reloadServers]);

  useEffect(() => {
    void reloadChannels();
  }, [reloadChannels]);

  useEffect(() => {
    setMembers([]);
    void reloadMembers();
  }, [reloadMembers]);

  // Opening a channel clears its unread marker and remembers it.
  useEffect(() => {
    if (!serverId || !channelId) return;
    localStorage.setItem(lastChannelKey(serverId), channelId);
    setChannelState((state) =>
      state
        ? {
            ...state,
            list: state.list.map((item) =>
              item.id === channelId ? { ...item, hasUnread: false } : item,
            ),
          }
        : state,
    );
  }, [serverId, channelId, channelState?.serverId]);

  useEffect(() => {
    const socket = getChatSocket();
    if (!socket) return;

    const join = () => {
      if (serverId) socket.emit('server:join', serverId);
      // Presence can only be read reliably once this socket is registered.
      window.setTimeout(() => void reloadMembers(), 600);
    };
    const onChannelUpdated = (payload: { channelId?: string }) => {
      if (payload.channelId === channelIdRef.current) return;
      setChannelState((state) =>
        state
          ? {
              ...state,
              list: state.list.map((item) =>
                item.id === payload.channelId
                  ? { ...item, hasUnread: true }
                  : item,
              ),
            }
          : state,
      );
    };
    const onPresence = (payload: {
      userId: string;
      status: PresenceStatus;
    }) => {
      setMembers((list) =>
        list.map((member) =>
          member.id === payload.userId
            ? { ...member, status: payload.status }
            : member,
        ),
      );
    };
    const onRestored = (payload: { status: PresenceStatus }) =>
      setStatus(payload.status);

    if (socket.connected) join();
    socket.on('connect', join);
    socket.on('channel:updated', onChannelUpdated);
    socket.on('presence:update', onPresence);
    socket.on('presence:restored', onRestored);

    return () => {
      socket.off('connect', join);
      socket.off('channel:updated', onChannelUpdated);
      socket.off('presence:update', onPresence);
      socket.off('presence:restored', onRestored);
    };
  }, [serverId, reloadMembers]);

  const setMyStatus = useCallback(
    (status: PresenceStatus) => {
      getChatSocket()?.emit('presence:set', { status });
      setStatus(status);
      setMembers((list) =>
        list.map((member) =>
          member.id === userId ? { ...member, status } : member,
        ),
      );
    },
    [userId],
  );

  const channels =
    channelState && channelState.serverId === serverId
      ? channelState.list
      : null;

  const value = useMemo<Workspace>(
    () => ({
      servers,
      server: servers?.find((item) => item.id === serverId) ?? null,
      channels,
      channel: channels?.find((item) => item.id === channelId) ?? null,
      // We are connected by definition, so never list ourselves as offline
      // because of a presence read that raced our own socket registering.
      members: members.map((member) =>
        member.id === userId ? { ...member, status: myStatus } : member,
      ),
      myStatus,
      setMyStatus,
      reloadServers,
      reloadChannels,
    }),
    [
      userId,
      servers,
      serverId,
      channels,
      channelId,
      members,
      myStatus,
      setMyStatus,
      reloadServers,
      reloadChannels,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}
