import { Box, Flex, Text } from '@chakra-ui/react';
import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { useWorkspace } from '../../app/workspace';
import { getChatSocket } from '../../app/realtime';
import type { Message } from '../../app/datamodels';
import { useChannelMessages } from '../../hooks/useChannelMessages';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useAuth } from '../../hooks/useAuth';
import ChatHeader from '../components/ChatHeader';
import MessageList from '../components/MessageList';
import Composer from '../components/Composer';
import ThreadPanel from '../components/ThreadPanel';
import MemberList from '../components/MemberList';

function TypingIndicator({ channelId }: { channelId: string }) {
  const colors = useThemedColors();
  const { members } = useWorkspace();
  const me = useAuth();
  const [typing, setTyping] = useState<Record<string, number>>({});
  const timers = useRef<Record<string, number>>({});

  useEffect(() => {
    setTyping({});
  }, [channelId]);

  const set = (payload: any, on: boolean) => {
    if (payload?.channelId !== channelId || !payload.userId) return;
    window.clearTimeout(timers.current[payload.userId]);
    if (on) {
      // Clients stop sending after a pause; expire stale indicators too.
      timers.current[payload.userId] = window.setTimeout(
        () => set(payload, false),
        6000,
      );
    }
    setTyping((current) => {
      const { [payload.userId]: _removed, ...rest } = current;
      return on ? { ...rest, [payload.userId]: Date.now() } : rest;
    });
  };

  useSocketEvent<any>(getChatSocket, 'typing:start', (p) => set(p, true), [
    channelId,
  ]);
  useSocketEvent<any>(getChatSocket, 'typing:stop', (p) => set(p, false), [
    channelId,
  ]);

  const names = Object.keys(typing)
    .filter((id) => id !== me?.id)
    .map((id) => members.find((member) => member.id === id)?.name ?? 'Someone');

  return (
    <Box
      h="20px"
      px="5"
      fontSize="xs"
      color={colors.textMuted}
      aria-live="polite"
    >
      {names.length ? (
        <Text isTruncated>
          <b>{names.slice(0, 3).join(', ')}</b>{' '}
          {names.length === 1 ? 'is' : 'are'} typing…
        </Text>
      ) : null}
    </Box>
  );
}

export default function IndexView() {
  const colors = useThemedColors();
  const { serverId = '', channelId = '' } = useParams<{
    serverId: string;
    channelId: string;
  }>();
  const location = useLocation();
  const { channels, channel } = useWorkspace();
  const history = useChannelMessages(serverId, channelId);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [threadRootId, setThreadRootId] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(
    () => localStorage.getItem('show_members') !== 'false',
  );

  useEffect(() => {
    setReplyTo(null);
    setThreadRootId(null);
  }, [channelId]);

  const threadRoot =
    history.messages.find((message) => message.id === threadRootId) ?? null;
  const focusId = (location.state as { focus?: string } | null)?.focus;

  // The channel was deleted or hidden from this user.
  if (channels && !channel) {
    return <Navigate to={`/servers/${serverId}`} replace />;
  }

  return (
    <>
      <ChatHeader
        channelName={channel?.name}
        showMembers={showMembers}
        onToggleMembers={() =>
          setShowMembers((value) => {
            localStorage.setItem('show_members', String(!value));
            return !value;
          })
        }
      />
      <Flex flex="1" minH={0}>
        <Flex
          flex="1"
          minW={0}
          direction="column"
          display={{ base: threadRoot ? 'none' : 'flex', lg: 'flex' }}
          bg={colors.grayLight}
        >
          <MessageList
            history={history}
            channelName={channel?.name ?? ''}
            focusId={focusId}
            onReply={setReplyTo}
            onOpenThread={(message) => setThreadRootId(message.id!)}
          />
          <TypingIndicator channelId={channelId} />
          <Box pb="5">
            <Composer
              serverId={serverId}
              channelId={channelId}
              placeholder={`Message #${channel?.name ?? 'channel'}`}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              onSent={history.add}
            />
          </Box>
        </Flex>
        {threadRoot ? (
          <ThreadPanel
            serverId={serverId}
            channelId={channelId}
            root={threadRoot}
            history={history}
            onClose={() => setThreadRootId(null)}
          />
        ) : showMembers ? (
          <Flex display={{ base: 'none', lg: 'flex' }}>
            <MemberList />
          </Flex>
        ) : null}
      </Flex>
    </>
  );
}
