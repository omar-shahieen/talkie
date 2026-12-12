import {
  Box,
  Flex,
  Input,
  InputGroup,
  InputLeftElement,
  Modal,
  ModalBody,
  ModalContent,
  ModalOverlay,
  Spinner,
  Text,
} from '@chakra-ui/react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import {
  searchMessages,
  normalizeMessage,
} from '../../app/services/message.service';
import type { Message } from '../../app/datamodels';
import { useWorkspace } from '../../app/workspace';
import UserAvatar from './UserAvatar';
import { dayLabel, timeLabel } from './MessageItem';
import { SearchIcon } from './icons';

export default function SearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const colors = useThemedColors();
  const navigate = useNavigate();
  const { serverId } = useParams<{ serverId?: string }>();
  const { channels } = useWorkspace();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Message[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const keyword = query.trim();
    if (keyword.length < 2) {
      setResults(null);
      return;
    }
    setBusy(true);
    setFailed(false);
    const timer = window.setTimeout(() => {
      searchMessages({ keyword, serverId, limit: 20 })
        .then((data) =>
          setResults((data.items ?? []).map((item) => normalizeMessage(item))),
        )
        .catch(() => setFailed(true))
        .finally(() => setBusy(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, serverId]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent mx="4" mt="12vh" bg={colors.grayMedium}>
        <ModalBody p="3">
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <SearchIcon color={colors.textMuted} />
            </InputLeftElement>
            <Input
              autoFocus
              aria-label="Search messages"
              placeholder={serverId ? 'Search this server' : 'Search messages'}
              value={query}
              bg={colors.grayDarkest}
              border="none"
              onChange={(event) => setQuery(event.target.value)}
            />
          </InputGroup>
          <Box mt="2" minH="60px">
            {busy ? (
              <Flex justify="center" p="4">
                <Spinner size="sm" />
              </Flex>
            ) : failed ? (
              <Text p="4" textAlign="center" color={colors.danger}>
                Search failed. Try again.
              </Text>
            ) : results === null ? (
              <Text
                p="4"
                textAlign="center"
                fontSize="sm"
                color={colors.textMuted}
              >
                Type at least two characters.
              </Text>
            ) : results.length === 0 ? (
              <Text
                p="4"
                textAlign="center"
                fontSize="sm"
                color={colors.textMuted}
              >
                No messages match “{query.trim()}”.
              </Text>
            ) : (
              results.map((message) => {
                const channel = channels?.find(
                  (item) => item.id === message.channel_id,
                );
                return (
                  <Flex
                    key={message.id}
                    as="button"
                    type="button"
                    w="full"
                    textAlign="left"
                    gap="3"
                    p="2"
                    borderRadius="6px"
                    _hover={{ bg: colors.darkLight }}
                    onClick={() => {
                      onClose();
                      if (serverId) {
                        navigate(
                          `/servers/${serverId}/channels/${message.channel_id}`,
                          {
                            state: { focus: message.id },
                          },
                        );
                      }
                    }}
                  >
                    <UserAvatar
                      size="sm"
                      name={message.app_users?.name}
                      src={message.app_users?.avatar}
                    />
                    <Box minW={0}>
                      <Flex gap="2" align="baseline">
                        <Text
                          fontWeight="600"
                          color={colors.white}
                          fontSize="sm"
                        >
                          {message.app_users?.name}
                        </Text>
                        <Text fontSize="xs" color={colors.textMuted}>
                          {channel ? `#${channel.name} · ` : ''}
                          {dayLabel(message.created_at)}{' '}
                          {timeLabel(message.created_at)}
                        </Text>
                      </Flex>
                      <Text fontSize="sm" noOfLines={2} color={colors.textMain}>
                        {message.text}
                      </Text>
                    </Box>
                  </Flex>
                );
              })
            )}
          </Box>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
