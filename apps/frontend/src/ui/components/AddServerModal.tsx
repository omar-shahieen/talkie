import {
  Button,
  Checkbox,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  VStack,
} from '@chakra-ui/react';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createServer } from '../../app/services/server.service';
import { useAuth } from '../../hooks/useAuth';
import { useWorkspace } from '../../app/workspace';

/** Accepts a bare invite code or a full invite link. */
export function parseInviteCode(value: string) {
  return value.trim().replace(/\/+$/, '').split('/').pop() ?? '';
}

export default function AddServerModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const user = useAuth();
  const navigate = useNavigate();
  const { reloadServers } = useWorkspace();
  const [name, setName] = useState('');
  const [isPublic, setPublic] = useState(false);
  const [invite, setInvite] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!user?.id || !name.trim()) return;
    setBusy(true);
    setError('');
    try {
      const server = await createServer({
        name: name.trim(),
        ownerId: user.id,
        isPublic,
      });
      await reloadServers();
      setName('');
      onClose();
      navigate(`/servers/${server.id}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Unable to create server.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent mx="4">
        <ModalHeader>Add a server</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb="6">
          <Tabs colorScheme="brand" isFitted onChange={() => setError('')}>
            <TabList>
              <Tab>Create</Tab>
              <Tab>Join with invite</Tab>
            </TabList>
            <TabPanels>
              <TabPanel px="0">
                <VStack
                  as="form"
                  onSubmit={submitCreate}
                  align="stretch"
                  spacing="4"
                >
                  <FormControl isInvalid={Boolean(error)} isRequired>
                    <FormLabel fontSize="sm">Server name</FormLabel>
                    <Input
                      autoFocus
                      maxLength={80}
                      placeholder="Study group, game night…"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                    />
                    <FormErrorMessage>{error}</FormErrorMessage>
                  </FormControl>
                  <Checkbox
                    colorScheme="brand"
                    isChecked={isPublic}
                    onChange={(event) => setPublic(event.target.checked)}
                  >
                    List this server publicly
                  </Checkbox>
                  <Button type="submit" colorScheme="brand" isLoading={busy}>
                    Create server
                  </Button>
                </VStack>
              </TabPanel>
              <TabPanel px="0">
                <VStack
                  as="form"
                  align="stretch"
                  spacing="4"
                  onSubmit={(event: React.FormEvent) => {
                    event.preventDefault();
                    const code = parseInviteCode(invite);
                    if (!code) return;
                    onClose();
                    navigate(`/invite/${code}`);
                  }}
                >
                  <FormControl isRequired>
                    <FormLabel fontSize="sm">Invite link or code</FormLabel>
                    <Input
                      value={invite}
                      onChange={(event) => setInvite(event.target.value)}
                    />
                    <FormHelperText>
                      Ask a server owner to send you one.
                    </FormHelperText>
                  </FormControl>
                  <Button type="submit" colorScheme="brand">
                    Continue
                  </Button>
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}
