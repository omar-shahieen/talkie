import {
  Button,
  Center,
  Heading,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from '@chakra-ui/react';
import React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { lastChannelKey, useWorkspace } from '../../app/workspace';
import ChatHeader from '../components/ChatHeader';
import AddServerModal from '../components/AddServerModal';

/** Landing page: forwards into a server, or invites the user to add one. */
export default function HomeView() {
  const colors = useThemedColors();
  const { serverId } = useParams<{ serverId?: string }>();
  const { servers, channels } = useWorkspace();
  const add = useDisclosure();

  if (serverId) {
    if (channels?.length) {
      const remembered = localStorage.getItem(lastChannelKey(serverId));
      const target = channels.find((c) => c.id === remembered) ?? channels[0];
      return (
        <Navigate to={`/servers/${serverId}/channels/${target.id}`} replace />
      );
    }
  } else if (servers?.length) {
    return <Navigate to={`/servers/${servers[0].id}`} replace />;
  }

  const loading = serverId ? channels === null : servers === null;

  return (
    <>
      <ChatHeader showMembers={false} onToggleMembers={() => {}} />
      <Center flex="1" p="6" bg={colors.grayLight}>
        {loading ? (
          <Spinner color={colors.accent} aria-label="Loading" />
        ) : serverId ? (
          <VStack textAlign="center" spacing="2">
            <Heading size="md">No channels to show</Heading>
            <Text color={colors.textMuted}>
              This server has no channels you can see yet.
            </Text>
          </VStack>
        ) : (
          <VStack textAlign="center" spacing="4" maxW="360px">
            <img src="/talkie-logo.png" alt="" width="72" height="72" />
            <Heading size="lg">Welcome to Talkie</Heading>
            <Text color={colors.textMuted}>
              Create a server for your friends or team, or join one with an
              invite link.
            </Text>
            <Button colorScheme="brand" onClick={add.onOpen}>
              Add a server
            </Button>
          </VStack>
        )}
      </Center>
      <AddServerModal isOpen={add.isOpen} onClose={add.onClose} />
    </>
  );
}
