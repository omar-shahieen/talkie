import {
  Box,
  Button,
  Flex,
  IconButton,
  Image,
  Link,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  Text,
  Textarea,
  Tooltip,
  useToast,
} from '@chakra-ui/react';
import React, { useState } from 'react';
import { useThemedColors } from '../theme/colors';
import type { Message, MessageAttachment } from '../../app/datamodels';
import {
  deleteMessage,
  deleteMessageForEveryone,
  editMessage,
} from '../../app/services/message.service';
import { normalizeBlobUrl } from '../../app/services/api.service';
import { canDeleteMessageForEveryone } from '../../app/access-control';
import UserAvatar, { colorFor } from './UserAvatar';
import MessageContent from './MessageContent';
import EmojiPicker from './EmojiPicker';
import { ConfirmDialog } from './dialogs';
import {
  FileIcon,
  PencilIcon,
  ReplyIcon,
  SmileIcon,
  ThreadIcon,
  TrashIcon,
} from './icons';

export const timeLabel = (date: Date | string) =>
  new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const dayLabel = (date: Date | string) => {
  const day = new Date(date);
  const days = Math.round(
    (new Date().setHours(0, 0, 0, 0) - new Date(day).setHours(0, 0, 0, 0)) /
      86_400_000,
  );
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return day.toLocaleDateString([], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

function formatSize(bytes?: number) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Attachment({ attachment }: { attachment: MessageAttachment }) {
  const colors = useThemedColors();
  const [broken, setBroken] = useState(false);
  const url = normalizeBlobUrl(attachment.url);

  if (attachment.mimeType?.startsWith('image/') && !broken) {
    return (
      <Link href={url} isExternal>
        <Image
          src={url}
          alt={attachment.fileName ?? 'Attached image'}
          maxH="300px"
          maxW="min(400px, 100%)"
          borderRadius="8px"
          onError={() => setBroken(true)}
        />
      </Link>
    );
  }

  return (
    <Flex
      align="center"
      gap="3"
      p="3"
      borderRadius="8px"
      border="1px solid"
      borderColor={colors.border}
      bg={colors.grayMedium}
      maxW="400px"
    >
      <FileIcon boxSize="26px" color={colors.textMuted} />
      <Box minW={0}>
        <Link
          href={url}
          isExternal
          color={colors.accentText}
          fontSize="sm"
          fontWeight="500"
          noOfLines={1}
        >
          {attachment.fileName ?? 'Attachment'}
        </Link>
        <Text fontSize="xs" color={colors.textMuted}>
          {formatSize(attachment.sizeBytes)}
        </Text>
      </Box>
    </Flex>
  );
}

export type MessageItemProps = {
  message: Message;
  /** Hides the avatar and name for consecutive messages by one author. */
  compact?: boolean;
  currentUserId?: string;
  myUsername?: string;
  repliedTo?: Message;
  replyCount?: number;
  highlighted?: boolean;
  onReact: (message: Message, emoji: string) => void;
  onReply?: (message: Message) => void;
  onOpenThread?: (message: Message) => void;
  onEdited: (id: string, changes: Partial<Message>) => void;
  onDeleted: (id: string) => void;
};

export default function MessageItem({
  message,
  compact,
  currentUserId,
  myUsername,
  repliedTo,
  replyCount,
  highlighted,
  onReact,
  onReply,
  onOpenThread,
  onEdited,
  onDeleted,
}: MessageItemProps) {
  const colors = useThemedColors();
  const toast = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<'me' | 'everyone' | null>(null);
  const own = Boolean(currentUserId && currentUserId === message.sent_by);
  const canDeleteForAll = canDeleteMessageForEveryone(
    currentUserId,
    message.sent_by,
    message.created_at,
  );
  const name = message.app_users?.name ?? 'Unknown user';
  const mentionsMe = Boolean(
    myUsername &&
      new RegExp(`@${myUsername}(?![\\w.-])`, 'i').test(message.text),
  );

  const reactions = new Map<string, { count: number; mine: boolean }>();
  (message.reactions ?? []).forEach(({ emoji, userId }) => {
    const group = reactions.get(emoji) ?? { count: 0, mine: false };
    reactions.set(emoji, {
      count: group.count + 1,
      mine: group.mine || userId === currentUserId,
    });
  });

  async function saveEdit() {
    const text = draft?.trim();
    if (!text || text === message.text) {
      setDraft(null);
      return;
    }
    try {
      await editMessage(message.id!, text);
      onEdited(message.id!, { text, edited_at: new Date().toISOString() });
      setDraft(null);
    } catch (error) {
      toast({
        title: 'Could not save your edit',
        description: (error as Error).message,
        status: 'error',
      });
    }
  }

  return (
    <Box
      id={`message-${message.id}`}
      role="group"
      position="relative"
      pl="72px"
      pr="4"
      pt={compact ? '1px' : '3'}
      pb="1px"
      bg={
        highlighted
          ? colors.accentSoft
          : mentionsMe
            ? 'rgba(240, 178, 50, 0.1)'
            : 'transparent'
      }
      boxShadow={mentionsMe ? `inset 2px 0 0 ${colors.warning}` : undefined}
      _hover={{ bg: highlighted ? colors.accentSoft : colors.messageHover }}
    >
      {repliedTo ? (
        <Flex
          align="center"
          gap="1"
          fontSize="13px"
          color={colors.textMuted}
          mb="1"
        >
          <ReplyIcon />
          <Text
            fontWeight="600"
            color={colorFor(repliedTo.app_users?.name)}
            flexShrink={0}
          >
            {repliedTo.app_users?.name}
          </Text>
          <Text noOfLines={1}>{repliedTo.text || 'Attachment'}</Text>
        </Flex>
      ) : null}

      {compact ? (
        <Text
          position="absolute"
          left="4"
          top="4px"
          w="48px"
          fontSize="10px"
          color={colors.textMuted}
          opacity={0}
          _groupHover={{ opacity: 1 }}
        >
          {timeLabel(message.created_at)}
        </Text>
      ) : (
        <>
          <UserAvatar
            position="absolute"
            left="4"
            top={repliedTo ? '9' : '3'}
            size="md"
            w="40px"
            h="40px"
            name={name}
            src={message.app_users?.avatar}
          />
          <Flex align="baseline" gap="2">
            <Text fontWeight="600" color={colors.white}>
              {name}
            </Text>
            <Text
              fontSize="xs"
              color={colors.textMuted}
              title={new Date(message.created_at).toLocaleString()}
            >
              {timeLabel(message.created_at)}
            </Text>
          </Flex>
        </>
      )}

      {draft !== null ? (
        <Box my="1">
          <Textarea
            autoFocus
            aria-label="Edit message"
            rows={2}
            value={draft}
            bg={colors.inputBg}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setDraft(null);
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                void saveEdit();
              }
            }}
          />
          <Text fontSize="xs" color={colors.textMuted} mt="1">
            Enter to save, Escape to cancel
          </Text>
        </Box>
      ) : (
        <>
          {message.text ? (
            <MessageContent text={message.text} myUsername={myUsername} />
          ) : null}
          {message.edited_at ? (
            <Text as="span" fontSize="10px" color={colors.textMuted}>
              (edited)
            </Text>
          ) : null}
        </>
      )}

      {message.attachments?.length ? (
        <Flex direction="column" gap="2" mt="1" align="flex-start">
          {message.attachments.map((attachment) => (
            <Attachment
              key={attachment.id ?? attachment.url}
              attachment={attachment}
            />
          ))}
        </Flex>
      ) : null}

      {reactions.size ? (
        <Flex wrap="wrap" gap="1" mt="1">
          {[...reactions].map(([emoji, { count, mine }]) => (
            <Button
              key={emoji}
              size="xs"
              h="26px"
              px="2"
              gap="1"
              border="1px solid"
              borderColor={mine ? colors.accent : 'transparent'}
              bg={mine ? colors.accentSoft : colors.grayMedium}
              aria-pressed={mine}
              aria-label={`${emoji} ${count}`}
              onClick={() => onReact(message, emoji)}
            >
              <span>{emoji}</span>
              <span>{count}</span>
            </Button>
          ))}
        </Flex>
      ) : null}

      {replyCount && onOpenThread ? (
        <Button
          size="xs"
          variant="link"
          color={colors.accentText}
          mt="1"
          leftIcon={<ThreadIcon />}
          onClick={() => onOpenThread(message)}
        >
          {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
        </Button>
      ) : null}

      {draft === null ? (
        <Flex
          position="absolute"
          top="-14px"
          right="4"
          zIndex={2}
          p="2px"
          borderRadius="8px"
          border="1px solid"
          borderColor={colors.border}
          bg={colors.surfaceElevated}
          boxShadow="md"
          opacity={0}
          _groupHover={{ opacity: 1 }}
          _focusWithin={{ opacity: 1 }}
        >
          {['👍', '❤️', '😂'].map((emoji) => (
            <IconButton
              key={emoji}
              aria-label={`React with ${emoji}`}
              size="xs"
              variant="ghost"
              icon={<span>{emoji}</span>}
              onClick={() => onReact(message, emoji)}
            />
          ))}
          <EmojiPicker
            size="xs"
            label="Add reaction"
            icon={<SmileIcon boxSize="15px" />}
            onSelect={(emoji) => onReact(message, emoji)}
          />
          {onReply ? (
            <Tooltip label="Reply" hasArrow>
              <IconButton
                aria-label="Reply"
                size="xs"
                variant="ghost"
                icon={<ReplyIcon boxSize="15px" />}
                onClick={() => onReply(message)}
              />
            </Tooltip>
          ) : null}
          {onOpenThread ? (
            <Tooltip label="Open thread" hasArrow>
              <IconButton
                aria-label="Open thread"
                size="xs"
                variant="ghost"
                icon={<ThreadIcon boxSize="15px" />}
                onClick={() => onOpenThread(message)}
              />
            </Tooltip>
          ) : null}
          {own ? (
            <>
              <Tooltip label="Edit" hasArrow>
                <IconButton
                  aria-label="Edit message"
                  size="xs"
                  variant="ghost"
                  icon={<PencilIcon boxSize="15px" />}
                  onClick={() => setDraft(message.text)}
                />
              </Tooltip>
              <Menu placement="bottom-end" isLazy>
                <MenuButton
                  as={IconButton}
                  aria-label="Delete message"
                  title="Delete"
                  size="xs"
                  variant="ghost"
                  color={colors.danger}
                  icon={<TrashIcon boxSize="15px" />}
                />
                <Portal>
                  <MenuList>
                    <MenuItem onClick={() => setConfirming('me')}>
                      Delete for me
                    </MenuItem>
                    {canDeleteForAll ? (
                      <MenuItem
                        color={colors.danger}
                        onClick={() => setConfirming('everyone')}
                      >
                        Delete for everyone
                      </MenuItem>
                    ) : null}
                  </MenuList>
                </Portal>
              </Menu>
            </>
          ) : null}
        </Flex>
      ) : null}

      <ConfirmDialog
        isOpen={confirming !== null}
        onClose={() => setConfirming(null)}
        title="Delete message"
        confirmLabel="Delete"
        onConfirm={async () => {
          await (confirming === 'everyone'
            ? deleteMessageForEveryone
            : deleteMessage)(message.id!);
          onDeleted(message.id!);
        }}
      >
        {confirming === 'everyone'
          ? 'Delete this message for everyone? This cannot be undone.'
          : 'Delete this message? This cannot be undone.'}
      </ConfirmDialog>
    </Box>
  );
}
