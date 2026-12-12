import {
  Avatar,
  Button,
  Center,
  Heading,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react';
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getAccessToken } from '../../app/authStorage';
import {
  acceptInvitation,
  InvitationPayload,
  resolveInvitation,
} from '../../app/services/invitation.service';
import { fetchMyServers } from '../../app/services/server.service';
import { PENDING_INVITE_KEY } from '../../routes/defaultRoute';
import { reloadCurrentUser, useAuth } from '../../hooks/useAuth';
import { useThemedColors } from '../theme/colors';

export default function InviteView() {
  const colors = useThemedColors();
  const navigate = useNavigate();
  const { inviteCode = '' } = useParams<{ inviteCode: string }>();
  const user = useAuth();
  const [invite, setInvite] = useState<InvitationPayload | null>(null);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const signedIn = Boolean(getAccessToken());

  useEffect(() => {
    resolveInvitation(inviteCode)
      .then(setInvite)
      .catch((reason: Error) => setError(reason.message));
  }, [inviteCode]);

  useEffect(() => {
    if (signedIn && !user) void reloadCurrentUser();
  }, [signedIn, user]);

  async function join() {
    if (!signedIn) {
      sessionStorage.setItem(PENDING_INVITE_KEY, inviteCode);
      navigate('/login');
      return;
    }
    setJoining(true);
    try {
      const before = new Set(
        (await fetchMyServers(user!.id!, { fresh: true })).map((s) => s.id),
      );
      await acceptInvitation(inviteCode);
      sessionStorage.removeItem(PENDING_INVITE_KEY);
      const joined = (await fetchMyServers(user!.id!, { fresh: true })).find(
        (s) => !before.has(s.id),
      );
      navigate(joined ? `/servers/${joined.id}` : '/app', { replace: true });
    } catch (reason) {
      const message = (reason as Error).message;
      // Already a member: nothing to accept, just go in.
      if (/already a member/i.test(message)) {
        sessionStorage.removeItem(PENDING_INVITE_KEY);
        navigate('/app', { replace: true });
        return;
      }
      setError(message);
      setJoining(false);
    }
  }

  return (
    <Center minH="100dvh" p="4" bg={colors.grayDarkest}>
      <VStack
        w="full"
        maxW="420px"
        spacing="4"
        p="8"
        borderRadius="12px"
        bg={colors.grayLight}
        textAlign="center"
      >
        {error ? (
          <>
            <Heading size="md">Invite unavailable</Heading>
            <Text color={colors.textMuted}>{error}</Text>
            <Button colorScheme="brand" onClick={() => navigate('/app')}>
              Go to Talkie
            </Button>
          </>
        ) : !invite ? (
          <Spinner color={colors.accent} aria-label="Loading invite" />
        ) : (
          <>
            <Text fontSize="sm" color={colors.textMuted}>
              You have been invited to join
            </Text>
            <Avatar
              size="xl"
              name={invite.name}
              src={invite.icon || undefined}
              bg={colors.accent}
              color="white"
            />
            <Heading size="lg">{invite.name}</Heading>
            <Text color={colors.textMuted} fontSize="sm">
              {invite.memberCount}{' '}
              {invite.memberCount === 1 ? 'member' : 'members'}
            </Text>
            <Button
              w="full"
              colorScheme="brand"
              isLoading={joining}
              onClick={() => void join()}
            >
              {signedIn ? 'Accept invite' : 'Sign in to accept'}
            </Button>
          </>
        )}
      </VStack>
    </Center>
  );
}
