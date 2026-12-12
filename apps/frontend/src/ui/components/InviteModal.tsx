import {
  Button,
  Flex,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Spinner,
  Text,
  useClipboard,
} from '@chakra-ui/react';
import React, { useEffect, useState } from 'react';
import { createServerInvitation } from '../../app/services/server.service';
import { parseInviteCode } from './AddServerModal';

export default function InviteModal({
  isOpen,
  onClose,
  serverId,
  serverName,
}: {
  isOpen: boolean;
  onClose: () => void;
  serverId: string;
  serverName: string;
}) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const clipboard = useClipboard(link);

  useEffect(() => {
    if (!isOpen) return;
    setLink('');
    setError('');
    createServerInvitation(serverId, 24)
      .then((result) => {
        const value = typeof result === 'string' ? result : result.inviteCode;
        setLink(`${window.location.origin}/invite/${parseInviteCode(value)}`);
      })
      .catch((reason: Error) => setError(reason.message));
  }, [isOpen, serverId]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent mx="4">
        <ModalHeader fontSize="lg">Invite people to {serverName}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb="6">
          {error ? (
            <Text color="red.400" fontSize="sm">
              {error}
            </Text>
          ) : link ? (
            <>
              <Flex gap="2">
                <Input
                  value={link}
                  isReadOnly
                  aria-label="Invite link"
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  colorScheme="brand"
                  onClick={clipboard.onCopy}
                  flexShrink={0}
                >
                  {clipboard.hasCopied ? 'Copied' : 'Copy'}
                </Button>
              </Flex>
              <Text mt="2" fontSize="xs" opacity={0.7}>
                This link expires in 24 hours.
              </Text>
            </>
          ) : (
            <Spinner />
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
