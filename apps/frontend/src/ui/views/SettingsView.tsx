import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Code,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  VStack,
  useColorMode,
  useToast,
} from '@chakra-ui/react';
import React, { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { reloadCurrentUser, useAuth } from '../../hooks/useAuth';
import {
  changePassword,
  initiateTfa,
  setTfa,
} from '../../app/services/auth-api.service';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  fetchFriends,
  fetchIncomingFriendRequests,
  fetchOutgoingFriendRequests,
  rejectFriendRequest,
  sendFriendRequest,
  unfriend,
} from '../../app/services/friends.service';
import {
  lookupUsers,
  searchUsers,
  updateProfile,
  UserPayload,
} from '../../app/services/user.service';
import UserAvatar from '../components/UserAvatar';

const TABS = ['account', 'security', 'friends', 'appearance'] as const;

const fullName = (user?: UserPayload) =>
  [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
  user?.username ||
  'Unknown user';

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const colors = useThemedColors();
  return (
    <Box mb="8">
      <Heading size="sm" color={colors.white}>
        {title}
      </Heading>
      {hint ? (
        <Text fontSize="sm" color={colors.textMuted} mb="3">
          {hint}
        </Text>
      ) : null}
      {children}
    </Box>
  );
}

function AccountTab() {
  const colors = useThemedColors();
  const user = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
        username: user.username ?? '',
      });
    }
  }, [user]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateProfile(form);
      await reloadCurrentUser();
      toast({ title: 'Profile saved', status: 'success', duration: 2000 });
    } catch (error) {
      toast({
        title: 'Could not save',
        description: (error as Error).message,
        status: 'error',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="My account" hint="This is how other people see you.">
      <Flex
        align="center"
        gap="4"
        mb="5"
        p="4"
        borderRadius="8px"
        bg={colors.grayMedium}
      >
        <UserAvatar size="lg" name={user?.name} src={user?.avatar} />
        <Box>
          <Text fontWeight="600" color={colors.white}>
            {user?.name}
          </Text>
          <Text fontSize="sm" color={colors.textMuted}>
            {user?.email}
          </Text>
        </Box>
      </Flex>
      <VStack
        as="form"
        onSubmit={save}
        align="stretch"
        spacing="4"
        maxW="420px"
      >
        {(
          [
            ['firstName', 'First name'],
            ['lastName', 'Last name'],
            ['username', 'Username'],
          ] as const
        ).map(([key, label]) => (
          <FormControl key={key}>
            <FormLabel fontSize="sm">{label}</FormLabel>
            <Input
              bg={colors.inputBg}
              border="none"
              value={form[key]}
              onChange={(event) =>
                setForm({ ...form, [key]: event.target.value })
              }
            />
          </FormControl>
        ))}
        <Button
          type="submit"
          colorScheme="brand"
          alignSelf="flex-start"
          isLoading={busy}
        >
          Save changes
        </Button>
      </VStack>
    </Section>
  );
}

function SecurityTab() {
  const colors = useThemedColors();
  const toast = useToast();
  const [passwords, setPasswords] = useState({
    old: '',
    next: '',
    confirm: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [tfaUri, setTfaUri] = useState('');
  const [code, setCode] = useState('');
  const [tfaMessage, setTfaMessage] = useState('');

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    if (passwords.next !== passwords.confirm) {
      return setPasswordError('New passwords do not match.');
    }
    try {
      await changePassword({
        oldPassword: passwords.old,
        newPassword: passwords.next,
        newPasswordConfirm: passwords.confirm,
      });
      setPasswords({ old: '', next: '', confirm: '' });
      setPasswordError('');
      toast({ title: 'Password updated', status: 'success', duration: 2000 });
    } catch (error) {
      setPasswordError((error as Error).message);
    }
  }

  async function toggleTfa(mode: 'enable' | 'disable') {
    try {
      await setTfa(mode, code);
      setCode('');
      setTfaMessage(`Two-factor authentication ${mode}d.`);
    } catch (error) {
      setTfaMessage((error as Error).message);
    }
  }

  const field = {
    bg: colors.inputBg,
    border: 'none',
    type: 'password',
  } as const;

  return (
    <>
      <Section title="Change password">
        <VStack
          as="form"
          onSubmit={submitPassword}
          align="stretch"
          spacing="4"
          maxW="420px"
        >
          <FormControl>
            <FormLabel fontSize="sm">Current password</FormLabel>
            <Input
              {...field}
              autoComplete="current-password"
              value={passwords.old}
              onChange={(e) =>
                setPasswords({ ...passwords, old: e.target.value })
              }
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">New password</FormLabel>
            <Input
              {...field}
              autoComplete="new-password"
              value={passwords.next}
              onChange={(e) =>
                setPasswords({ ...passwords, next: e.target.value })
              }
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Confirm new password</FormLabel>
            <Input
              {...field}
              autoComplete="new-password"
              value={passwords.confirm}
              onChange={(e) =>
                setPasswords({ ...passwords, confirm: e.target.value })
              }
            />
          </FormControl>
          {passwordError ? (
            <Text role="alert" fontSize="sm" color={colors.danger}>
              {passwordError}
            </Text>
          ) : null}
          <Button
            type="submit"
            colorScheme="brand"
            alignSelf="flex-start"
            isDisabled={!passwords.old || !passwords.next}
          >
            Update password
          </Button>
        </VStack>
      </Section>

      <Section
        title="Two-factor authentication"
        hint="Protect your account with a code from an authenticator app."
      >
        <VStack align="stretch" spacing="4" maxW="420px">
          <Button
            alignSelf="flex-start"
            onClick={async () => {
              try {
                setTfaUri((await initiateTfa())?.uri ?? '');
                setTfaMessage(
                  'Add this key to your authenticator app, then enter a code below.',
                );
              } catch (error) {
                setTfaMessage((error as Error).message);
              }
            }}
          >
            Generate setup key
          </Button>
          {tfaUri ? (
            <Code
              p="3"
              borderRadius="6px"
              fontSize="xs"
              wordBreak="break-all"
              bg={colors.grayDarkest}
              color={colors.textMain}
            >
              {tfaUri}
            </Code>
          ) : null}
          <FormControl>
            <FormLabel fontSize="sm">6-digit code</FormLabel>
            <Input
              bg={colors.inputBg}
              border="none"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </FormControl>
          <Flex gap="2">
            <Button
              colorScheme="brand"
              isDisabled={!code}
              onClick={() => void toggleTfa('enable')}
            >
              Enable
            </Button>
            <Button
              isDisabled={!code}
              onClick={() => void toggleTfa('disable')}
            >
              Disable
            </Button>
          </Flex>
          {tfaMessage ? (
            <Text role="status" fontSize="sm" color={colors.textDim}>
              {tfaMessage}
            </Text>
          ) : null}
        </VStack>
      </Section>
    </>
  );
}

type Person = UserPayload & { requestId?: string };

function FriendsTab() {
  const colors = useThemedColors();
  const me = useAuth();
  const [friends, setFriends] = useState<Person[]>([]);
  const [incoming, setIncoming] = useState<Person[]>([]);
  const [outgoing, setOutgoing] = useState<Person[]>([]);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<UserPayload[] | null>(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!me?.id) return;
    const [friendships, inc, out] = await Promise.all([
      fetchFriends(),
      fetchIncomingFriendRequests(),
      fetchOutgoingFriendRequests(),
    ]);
    const friendIds = friendships.map((f) =>
      f.userId1 === me.id ? f.userId2 : f.userId1,
    );
    const profiles = new Map(
      (
        await lookupUsers([
          ...friendIds,
          ...inc.map((r) => r.senderId),
          ...out.map((r) => r.receiverId),
        ])
      ).map((user) => [user.id, user]),
    );
    const person = (id: string, requestId?: string): Person => ({
      ...(profiles.get(id) ?? { id }),
      requestId,
    });
    setFriends(friendIds.map((id) => person(id)));
    setIncoming(inc.map((r) => person(r.senderId, r.id)));
    setOutgoing(out.map((r) => person(r.receiverId, r.id)));
  }, [me?.id]);

  useEffect(() => {
    load().catch((error: Error) => setMessage(error.message));
  }, [load]);

  async function act(action: () => Promise<unknown>) {
    try {
      await action();
      setMessage('');
      await load();
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  const row = (person: Person, actions: React.ReactNode) => (
    <Flex
      key={person.requestId ?? person.id}
      align="center"
      gap="3"
      p="3"
      borderRadius="8px"
      bg={colors.grayMedium}
    >
      <UserAvatar name={fullName(person)} src={person.avatar} />
      <Box flex="1" minW={0}>
        <Text fontWeight="600" color={colors.white} isTruncated>
          {fullName(person)}
        </Text>
        {person.username ? (
          <Text fontSize="xs" color={colors.textMuted}>
            @{person.username}
          </Text>
        ) : null}
      </Box>
      {actions}
    </Flex>
  );

  return (
    <>
      <Section title="Add a friend" hint="Search by username, name or email.">
        <Flex
          as="form"
          gap="2"
          maxW="420px"
          onSubmit={async (event: React.FormEvent) => {
            event.preventDefault();
            if (query.trim().length < 2)
              return setMessage('Type at least 2 characters.');
            try {
              setFound(await searchUsers(query.trim()));
              setMessage('');
            } catch (error) {
              setMessage((error as Error).message);
            }
          }}
        >
          <Input
            aria-label="Search users"
            bg={colors.inputBg}
            border="none"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Button type="submit" colorScheme="brand">
            Search
          </Button>
        </Flex>
        <VStack align="stretch" mt="3" maxW="480px">
          {found?.length === 0 ? (
            <Text fontSize="sm" color={colors.textMuted}>
              No users found.
            </Text>
          ) : null}
          {found?.map((user) =>
            row(
              user,
              <Button
                size="sm"
                colorScheme="brand"
                onClick={() =>
                  void act(async () => {
                    await sendFriendRequest(user.id);
                    setFound(null);
                    setMessage(`Friend request sent to ${fullName(user)}.`);
                  })
                }
              >
                Add friend
              </Button>,
            ),
          )}
        </VStack>
        {message ? (
          <Alert
            status="info"
            mt="3"
            maxW="480px"
            borderRadius="6px"
            fontSize="sm"
            role="status"
          >
            <AlertIcon />
            {message}
          </Alert>
        ) : null}
      </Section>

      {incoming.length ? (
        <Section title={`Requests for you — ${incoming.length}`}>
          <VStack align="stretch" maxW="480px">
            {incoming.map((p) =>
              row(
                p,
                <Flex gap="2">
                  <Button
                    size="sm"
                    colorScheme="green"
                    onClick={() =>
                      void act(() => acceptFriendRequest(p.requestId!))
                    }
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      void act(() => rejectFriendRequest(p.requestId!))
                    }
                  >
                    Decline
                  </Button>
                </Flex>,
              ),
            )}
          </VStack>
        </Section>
      ) : null}

      {outgoing.length ? (
        <Section title={`Sent requests — ${outgoing.length}`}>
          <VStack align="stretch" maxW="480px">
            {outgoing.map((p) =>
              row(
                p,
                <Button
                  size="sm"
                  onClick={() =>
                    void act(() => cancelFriendRequest(p.requestId!))
                  }
                >
                  Cancel
                </Button>,
              ),
            )}
          </VStack>
        </Section>
      ) : null}

      <Section title={`Friends — ${friends.length}`}>
        <VStack align="stretch" maxW="480px">
          {friends.length === 0 ? (
            <Text fontSize="sm" color={colors.textMuted}>
              No friends yet.
            </Text>
          ) : null}
          {friends.map((p) =>
            row(
              p,
              <Button
                size="sm"
                variant="ghost"
                color={colors.danger}
                onClick={() => void act(() => unfriend(p.id))}
              >
                Remove
              </Button>,
            ),
          )}
        </VStack>
      </Section>
    </>
  );
}

function AppearanceTab() {
  const { colorMode, setColorMode } = useColorMode();
  return (
    <Section title="Theme" hint="Choose how Talkie looks on this device.">
      <Flex gap="3">
        {(['dark', 'light'] as const).map((mode) => (
          <Button
            key={mode}
            colorScheme={colorMode === mode ? 'brand' : 'gray'}
            aria-pressed={colorMode === mode}
            onClick={() => setColorMode(mode)}
          >
            {mode === 'dark' ? 'Dark' : 'Light'}
          </Button>
        ))}
      </Flex>
    </Section>
  );
}

export default function SettingsView() {
  const user = useAuth();
  const colors = useThemedColors();
  const [params, setParams] = useSearchParams();
  const requested = TABS.indexOf(params.get('tab') as (typeof TABS)[number]);
  const index = requested === -1 ? 0 : requested;

  return (
    <>
      <Flex align="center" justify="space-between" mb="4" gap="3" wrap="wrap">
        <Heading as="h1" size="lg" color={colors.white}>
          Settings
        </Heading>
        {user?.appRole === 'admin' ? (
          <Button as={RouterLink} to="/settings/admin" size="sm">
            Admin console
          </Button>
        ) : null}
      </Flex>
      <Tabs
        index={index}
        onChange={(i) => setParams({ tab: TABS[i] })}
        colorScheme="brand"
        isLazy
      >
        <TabList overflowX="auto">
          <Tab>My account</Tab>
          <Tab>Security</Tab>
          <Tab>Friends</Tab>
          <Tab>Appearance</Tab>
        </TabList>
        <TabPanels>
          <TabPanel px="0" pt="6">
            <AccountTab />
          </TabPanel>
          <TabPanel px="0" pt="6">
            <SecurityTab />
          </TabPanel>
          <TabPanel px="0" pt="6">
            <FriendsTab />
          </TabPanel>
          <TabPanel px="0" pt="6">
            <AppearanceTab />
          </TabPanel>
        </TabPanels>
      </Tabs>
    </>
  );
}
