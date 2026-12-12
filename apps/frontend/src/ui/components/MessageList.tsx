import {
  Box,
  Button,
  Divider,
  Flex,
  Heading,
  Spinner,
  Text,
} from '@chakra-ui/react';
import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useThemedColors } from '../theme/colors';
import type { Message } from '../../app/datamodels';
import type { ChannelMessages } from '../../hooks/useChannelMessages';
import { useAuth } from '../../hooks/useAuth';
import MessageItem, { dayLabel } from './MessageItem';
import { HashIcon } from './icons';

const GROUP_WINDOW_MS = 7 * 60 * 1000;

/** Thread replies live in the thread panel, not in the channel timeline. */
export const isThreadReply = (message: Message) =>
  Boolean(
    message.threadRootMessageId && message.threadRootMessageId !== message.id,
  );

export default function MessageList({
  history,
  channelName,
  focusId,
  onReply,
  onOpenThread,
}: {
  history: ChannelMessages;
  channelName: string;
  focusId?: string;
  onReply: (message: Message) => void;
  onOpenThread: (message: Message) => void;
}) {
  const colors = useThemedColors();
  const user = useAuth();
  const { messages, status, hasOlder, loadingOlder } = history;
  const scroller = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const heightBeforeOlder = useRef<number | null>(null);
  const [away, setAway] = useState(false);

  const { timeline, byId, replyCounts } = useMemo(() => {
    const counts = new Map<string, number>();
    messages.filter(isThreadReply).forEach((message) => {
      const root = message.threadRootMessageId!;
      counts.set(root, (counts.get(root) ?? 0) + 1);
    });
    return {
      timeline: messages.filter((message) => !isThreadReply(message)),
      byId: new Map(messages.map((message) => [message.id, message])),
      replyCounts: counts,
    };
  }, [messages]);

  const newest = timeline[timeline.length - 1];

  const toBottom = () => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  };

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return;
    if (heightBeforeOlder.current !== null && !loadingOlder) {
      // Keep the reader's place when older history is prepended.
      node.scrollTop += node.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    } else if (pinned.current || newest?.sent_by === user?.id) {
      toBottom();
    }
  }, [timeline.length, newest?.id, loadingOlder, status]);

  useEffect(() => {
    if (focusId && status === 'ready') {
      pinned.current = false;
      document
        .getElementById(`message-${focusId}`)
        ?.scrollIntoView({ block: 'center' });
    }
  }, [focusId, status]);

  function onScroll() {
    const node = scroller.current!;
    const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
    pinned.current = distance < 80;
    setAway(distance > 400);

    if (node.scrollTop < 120 && hasOlder && !loadingOlder) {
      heightBeforeOlder.current = node.scrollHeight;
      void history.loadOlder();
    }
  }

  if (status !== 'ready' && !messages.length) {
    return (
      <Flex flex="1" align="center" justify="center" direction="column" gap="3">
        {status === 'loading' ? (
          <Spinner color={colors.accent} aria-label="Loading messages" />
        ) : (
          <>
            <Text color={colors.textMuted}>Messages could not be loaded.</Text>
            <Button size="sm" onClick={() => void history.reload()}>
              Try again
            </Button>
          </>
        )}
      </Flex>
    );
  }

  return (
    <Box flex="1" minH={0} position="relative">
      <Box
        ref={scroller}
        onScroll={onScroll}
        // Images grow after layout; stay pinned when they load.
        onLoadCapture={() => pinned.current && toBottom()}
        h="100%"
        overflowY="auto"
        role="log"
        aria-label={`Messages in ${channelName}`}
      >
        <Flex direction="column" justify="flex-end" minH="100%" pb="4">
          {hasOlder ? (
            <Flex justify="center" py="4">
              <Spinner size="sm" />
            </Flex>
          ) : (
            <Box px="4" pt="8" pb="2">
              <Flex
                boxSize="64px"
                borderRadius="full"
                bg={colors.darkLight}
                align="center"
                justify="center"
                mb="2"
              >
                <HashIcon boxSize="36px" />
              </Flex>
              <Heading as="h2" size="lg" color={colors.white}>
                Welcome to #{channelName}
              </Heading>
              <Text color={colors.textMuted} fontSize="sm">
                {timeline.length
                  ? 'This is the start of the channel.'
                  : 'No messages yet. Say hello!'}
              </Text>
            </Box>
          )}

          {timeline.map((message, index) => {
            const previous = timeline[index - 1];
            const date = new Date(message.created_at);
            const newDay =
              !previous ||
              new Date(previous.created_at).toDateString() !==
                date.toDateString();
            const repliedTo = message.parentMessageId
              ? byId.get(message.parentMessageId)
              : undefined;
            const compact =
              !newDay &&
              !message.parentMessageId &&
              previous.sent_by === message.sent_by &&
              date.getTime() - new Date(previous.created_at).getTime() <
                GROUP_WINDOW_MS;

            return (
              <React.Fragment key={message.id}>
                {newDay ? (
                  <Flex align="center" gap="2" px="4" mt="4">
                    <Divider borderColor={colors.borderStrong} />
                    <Text
                      fontSize="xs"
                      fontWeight="600"
                      color={colors.textMuted}
                      whiteSpace="nowrap"
                    >
                      {dayLabel(date)}
                    </Text>
                    <Divider borderColor={colors.borderStrong} />
                  </Flex>
                ) : null}
                <MessageItem
                  message={message}
                  compact={compact}
                  currentUserId={user?.id}
                  myUsername={user?.username}
                  repliedTo={repliedTo}
                  replyCount={replyCounts.get(message.id!)}
                  highlighted={message.id === focusId}
                  onReact={history.toggleReaction}
                  onReply={onReply}
                  onOpenThread={onOpenThread}
                  onEdited={history.update}
                  onDeleted={history.remove}
                />
              </React.Fragment>
            );
          })}
        </Flex>
      </Box>

      {away ? (
        <Button
          position="absolute"
          bottom="2"
          right="6"
          size="sm"
          colorScheme="brand"
          borderRadius="full"
          onClick={toBottom}
        >
          Jump to latest ↓
        </Button>
      ) : null}
    </Box>
  );
}
