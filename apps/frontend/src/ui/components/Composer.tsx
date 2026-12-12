import {
  Box,
  Flex,
  IconButton,
  Spinner,
  Text,
  Textarea,
  Tooltip,
  useToast,
} from '@chakra-ui/react';
import React, { useEffect, useRef, useState } from 'react';
import { useThemedColors } from '../theme/colors';
import { getChatSocket } from '../../app/realtime';
import type { Message } from '../../app/datamodels';
import {
  MessageAttachmentInput,
  sendMessage,
  uploadMessageFiles,
} from '../../app/services/message.service';
import { useWorkspace } from '../../app/workspace';
import UserAvatar from './UserAvatar';
import EmojiPicker from './EmojiPicker';
import {
  CloseIcon,
  FileIcon,
  PaperclipIcon,
  SendIcon,
  SmileIcon,
} from './icons';

const MAX_LENGTH = 4000;
const MENTION = /(?:^|\s)@([\w.-]*)$/;

export default function Composer({
  serverId,
  channelId,
  placeholder,
  replyTo,
  onCancelReply,
  threadRoot,
  onSent,
}: {
  serverId: string;
  channelId: string;
  placeholder: string;
  replyTo?: Message | null;
  onCancelReply?: () => void;
  threadRoot?: Message;
  onSent: (message: Message) => void;
}) {
  const colors = useThemedColors();
  const toast = useToast();
  const { members } = useWorkspace();
  const [text, setText] = useState('');
  const [caret, setCaret] = useState(0);
  const [pick, setPick] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [attachments, setAttachments] = useState<MessageAttachmentInput[]>([]);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const typing = useRef<number | null>(null);

  const query = text.slice(0, caret).match(MENTION)?.[1];
  const suggestions =
    query === undefined || dismissed
      ? []
      : members
          .filter((member) =>
            `${member.username} ${member.name}`
              .toLowerCase()
              .includes(query.toLowerCase()),
          )
          .slice(0, 6);

  function stopTyping() {
    if (typing.current === null) return;
    window.clearTimeout(typing.current);
    typing.current = null;
    getChatSocket()?.emit('typing:stop', { serverId, channelId });
  }

  function noteTyping() {
    if (typing.current === null) {
      getChatSocket()?.emit('typing:start', { serverId, channelId });
    } else {
      window.clearTimeout(typing.current);
    }
    typing.current = window.setTimeout(stopTyping, 2500);
  }

  useEffect(() => stopTyping, [channelId]);
  useEffect(() => {
    input.current?.focus();
  }, [channelId, replyTo?.id]);

  useEffect(() => {
    const node = input.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 200)}px`;
  }, [text]);

  function mention(username: string) {
    const before = text.slice(0, caret).replace(/@[\w.-]*$/, `@${username} `);
    setText(before + text.slice(caret));
    setCaret(before.length);
    input.current?.focus();
    requestAnimationFrame(() =>
      input.current?.setSelectionRange(before.length, before.length),
    );
  }

  async function upload(list: File[]) {
    if (!list.length) return;
    setUploading(true);
    try {
      const uploaded = await uploadMessageFiles(channelId, list);
      setAttachments((current) => [...current, ...uploaded]);
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: (error as Error).message,
        status: 'error',
      });
    } finally {
      setUploading(false);
    }
  }

  async function send() {
    const content = text.trim();
    if ((!content && !attachments.length) || sending || uploading) return;
    setSending(true);
    stopTyping();

    const mentioned = members
      .filter((member) =>
        new RegExp(`@${member.username}(?![\\w.-])`, 'i').test(content),
      )
      .map((member) => member.id);

    try {
      const sent = await sendMessage({
        channelId,
        content,
        parentMessageId: threadRoot?.id ?? replyTo?.id,
        threadRootMessageId: threadRoot?.id,
        attachments,
        mentions: mentioned,
      });
      setText('');
      setAttachments([]);
      onCancelReply?.();
      onSent(sent);
    } catch (error) {
      toast({
        title: 'Message not sent',
        description: (error as Error).message,
        status: 'error',
      });
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;

    if (suggestions.length) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setPick(
          (value) => (value + step + suggestions.length) % suggestions.length,
        );
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        mention(suggestions[pick % suggestions.length].username);
        return;
      }
      if (event.key === 'Escape') {
        setDismissed(true);
        return;
      }
    }

    if (event.key === 'Escape') onCancelReply?.();
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  const canSend = Boolean(text.trim() || attachments.length) && !uploading;

  return (
    <Box
      px="4"
      position="relative"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        void upload([...event.dataTransfer.files]);
      }}
    >
      {suggestions.length ? (
        <Box
          position="absolute"
          bottom="100%"
          left="4"
          right="4"
          mb="1"
          p="1"
          borderRadius="8px"
          bg={colors.floating}
          boxShadow="xl"
          zIndex={5}
          role="listbox"
          aria-label="Members to mention"
        >
          {suggestions.map((member, index) => (
            <Flex
              key={member.id}
              as="button"
              type="button"
              role="option"
              aria-selected={index === pick % suggestions.length}
              w="full"
              align="center"
              gap="2"
              p="2"
              borderRadius="4px"
              bg={
                index === pick % suggestions.length
                  ? colors.darkLight
                  : 'transparent'
              }
              onMouseDown={(event: React.MouseEvent) => event.preventDefault()}
              onClick={() => mention(member.username)}
            >
              <UserAvatar size="xs" name={member.name} src={member.avatar} />
              <Text fontSize="sm" color={colors.white}>
                {member.name}
              </Text>
              <Text fontSize="sm" color={colors.textMuted}>
                @{member.username}
              </Text>
            </Flex>
          ))}
        </Box>
      ) : null}

      {replyTo ? (
        <Flex
          align="center"
          justify="space-between"
          px="3"
          py="1"
          bg={colors.grayMedium}
          borderTopRadius="8px"
          fontSize="sm"
        >
          <Text noOfLines={1} color={colors.textDim}>
            Replying to <b>{replyTo.app_users?.name}</b>
          </Text>
          <IconButton
            aria-label="Cancel reply"
            size="xs"
            variant="ghost"
            icon={<CloseIcon />}
            onClick={onCancelReply}
          />
        </Flex>
      ) : null}

      <Box
        bg={colors.inputBg}
        borderRadius="8px"
        borderTopRadius={replyTo ? 0 : '8px'}
      >
        {attachments.length || uploading ? (
          <Flex
            wrap="wrap"
            gap="2"
            p="3"
            borderBottom="1px solid"
            borderColor={colors.border}
          >
            {attachments.map((attachment) => (
              <Flex
                key={attachment.url}
                align="center"
                gap="2"
                pl="3"
                pr="1"
                py="1"
                borderRadius="6px"
                bg={colors.grayMedium}
                fontSize="sm"
              >
                <FileIcon />
                <Text maxW="200px" noOfLines={1}>
                  {attachment.fileName}
                </Text>
                <IconButton
                  aria-label={`Remove ${attachment.fileName}`}
                  size="xs"
                  variant="ghost"
                  icon={<CloseIcon />}
                  onClick={() =>
                    setAttachments((current) =>
                      current.filter((item) => item.url !== attachment.url),
                    )
                  }
                />
              </Flex>
            ))}
            {uploading ? <Spinner size="sm" aria-label="Uploading" /> : null}
          </Flex>
        ) : null}

        <Flex align="flex-end" gap="1" p="1.5">
          <Tooltip label="Attach files" hasArrow>
            <IconButton
              aria-label="Attach files"
              size="sm"
              variant="ghost"
              icon={<PaperclipIcon boxSize="19px" />}
              onClick={() => files.current?.click()}
            />
          </Tooltip>
          <input
            ref={files}
            type="file"
            multiple
            hidden
            data-testid="file-input"
            onChange={(event) => {
              void upload([...(event.target.files ?? [])]);
              event.target.value = '';
            }}
          />
          <Textarea
            ref={input}
            aria-label={placeholder}
            placeholder={placeholder}
            rows={1}
            minH="32px"
            py="5px"
            px="2"
            resize="none"
            variant="unstyled"
            color={colors.textMain}
            maxLength={MAX_LENGTH}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setCaret(event.target.selectionStart);
              setDismissed(false);
              setPick(0);
              if (event.target.value) noteTyping();
              else stopTyping();
            }}
            onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            onPaste={(event) => {
              const pasted = [...event.clipboardData.files];
              if (pasted.length) {
                event.preventDefault();
                void upload(pasted);
              }
            }}
          />
          <EmojiPicker
            label="Insert emoji"
            icon={<SmileIcon boxSize="19px" />}
            onSelect={(emoji) => setText((value) => value + emoji)}
          />
          <IconButton
            aria-label="Send message"
            size="sm"
            variant={canSend ? 'solid' : 'ghost'}
            colorScheme={canSend ? 'brand' : 'gray'}
            isDisabled={!canSend}
            isLoading={sending}
            icon={<SendIcon boxSize="18px" />}
            onClick={() => void send()}
          />
        </Flex>
      </Box>
      {text.length > MAX_LENGTH - 200 ? (
        <Text textAlign="right" fontSize="xs" color={colors.textMuted}>
          {MAX_LENGTH - text.length} characters left
        </Text>
      ) : null}
    </Box>
  );
}
