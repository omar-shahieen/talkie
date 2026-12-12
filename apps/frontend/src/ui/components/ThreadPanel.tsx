import { Box, Divider, Flex, IconButton, Text } from '@chakra-ui/react';
import React, { useEffect, useRef } from 'react';
import { useThemedColors } from '../theme/colors';
import type { Message } from '../../app/datamodels';
import type { ChannelMessages } from '../../hooks/useChannelMessages';
import { useAuth } from '../../hooks/useAuth';
import MessageItem from './MessageItem';
import Composer from './Composer';
import { CloseIcon, ThreadIcon } from './icons';

export default function ThreadPanel({
  serverId,
  channelId,
  root,
  history,
  onClose,
}: {
  serverId: string;
  channelId: string;
  root: Message;
  history: ChannelMessages;
  onClose: () => void;
}) {
  const colors = useThemedColors();
  const user = useAuth();
  const end = useRef<HTMLDivElement>(null);
  const replies = history.messages.filter(
    (message) =>
      message.threadRootMessageId === root.id && message.id !== root.id,
  );
  const { loadThread } = history;

  useEffect(() => {
    loadThread(root.id!).catch(() => {});
  }, [root.id, loadThread]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [replies.length]);

  const shared = {
    currentUserId: user?.id,
    myUsername: user?.username,
    onReact: history.toggleReaction,
    onEdited: history.update,
    onDeleted: history.remove,
  };

  return (
    <Flex
      as="aside"
      aria-label="Thread"
      direction="column"
      w={{ base: '100%', lg: '380px' }}
      flexShrink={0}
      minH={0}
      borderLeft="1px solid"
      borderColor={colors.grayDarkest}
    >
      <Flex
        align="center"
        gap="2"
        px="4"
        h="48px"
        flexShrink={0}
        borderBottom="1px solid"
        borderColor={colors.grayDarkest}
      >
        <ThreadIcon boxSize="18px" />
        <Text fontWeight="600" color={colors.white} flex="1">
          Thread
        </Text>
        <IconButton
          aria-label="Close thread"
          size="sm"
          variant="ghost"
          icon={<CloseIcon boxSize="16px" />}
          onClick={onClose}
        />
      </Flex>
      <Box flex="1" overflowY="auto" pb="3">
        <MessageItem message={root} {...shared} />
        <Flex align="center" gap="2" px="4" my="2">
          <Text fontSize="xs" color={colors.textMuted} whiteSpace="nowrap">
            {replies.length
              ? `${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`
              : 'No replies yet'}
          </Text>
          <Divider borderColor={colors.borderStrong} />
        </Flex>
        {replies.map((message) => (
          <MessageItem key={message.id} message={message} {...shared} />
        ))}
        <div ref={end} />
      </Box>
      <Box pb="4">
        <Composer
          serverId={serverId}
          channelId={channelId}
          threadRoot={root}
          placeholder="Reply in thread"
          onSent={history.add}
        />
      </Box>
    </Flex>
  );
}
