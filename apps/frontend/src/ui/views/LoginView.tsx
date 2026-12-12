import {
  Box,
  Button,
  Divider,
  Flex,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Heading,
  Input,
  InputGroup,
  InputRightElement,
  Text,
  VStack,
} from '@chakra-ui/react';
import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAccessToken } from '../../app/authStorage';
import {
  getGoogleAuthUrl,
  login,
  requestPasswordReset,
  signup,
  verifyTfa,
} from '../../app/services/auth-api.service';
import { resolveDefaultRedirectRoute } from '../../routes/defaultRoute';
import { useThemedColors } from '../theme/colors';

function decodeJwtPayload(token: string) {
  const payloadPart = token.split('.')[1];
  if (!payloadPart) return null;
  const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  try {
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

type Fields = Record<
  | 'firstName'
  | 'lastName'
  | 'username'
  | 'email'
  | 'password'
  | 'passwordConfirm'
  | 'tfaToken',
  string
>;

const EMPTY: Fields = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  passwordConfirm: '',
  tfaToken: '',
};

export default function LoginView() {
  const colors = useThemedColors();
  const location = useLocation();
  const [mode, setMode] = useState<'signin' | 'signup'>(
    new URLSearchParams(location.search).get('mode') === 'signup'
      ? 'signup'
      : 'signin',
  );
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [tfaLoginToken, setTfaLoginToken] = useState(
    () => localStorage.getItem('pending_tfa_login_token') ?? '',
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [signedInRoute, setSignedInRoute] = useState<string | null>(null);

  useEffect(() => {
    if (getAccessToken()) {
      void resolveDefaultRedirectRoute().then(setSignedInRoute);
    }
  }, []);

  if (signedInRoute && signedInRoute !== '/login') {
    return <Navigate to={signedInRoute} replace />;
  }

  const set =
    (key: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement>) =>
      setFields((current) => ({ ...current, [key]: event.target.value }));

  async function finishLogin(accessToken: string) {
    const payload = decodeJwtPayload(accessToken);
    localStorage.removeItem('pending_tfa_login_token');
    localStorage.setItem('access_token', accessToken);
    localStorage.removeItem('token');
    localStorage.setItem(
      'user',
      JSON.stringify({
        id: payload?.sub ?? '',
        email: payload?.email ?? fields.email,
        name: (payload?.email ?? fields.email).split('@')[0] || 'User',
        avatar: null,
      }),
    );
    window.location.replace(await resolveDefaultRedirectRoute());
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (tfaLoginToken) {
      if (!fields.tfaToken) return setError('Enter the 6-digit code.');
      setBusy(true);
      try {
        const data = await verifyTfa({
          tfaToken: fields.tfaToken,
          tfaLoginToken,
        });
        if (!data?.access_token) throw new Error('Verification failed.');
        await finishLogin(data.access_token);
      } catch (reason) {
        setError((reason as Error).message);
        setBusy(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (fields.password !== fields.passwordConfirm) {
        return setError('Passwords do not match.');
      }
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        await signup({
          firstName: fields.firstName,
          lastName: fields.lastName,
          username: fields.username,
          email: fields.email,
          password: fields.password,
          passwordConfirm: fields.passwordConfirm,
        });
      }
      const data = await login({
        email: fields.email,
        password: fields.password,
      });
      if (data?.tfaRequired) {
        setTfaLoginToken(data.tfaLoginToken ?? '');
        setNotice('Enter the 6-digit code from your authenticator app.');
        setBusy(false);
        return;
      }
      if (!data?.access_token) throw new Error('Sign in failed.');
      await finishLogin(data.access_token);
    } catch (reason) {
      setError((reason as Error).message);
      setBusy(false);
    }
  }

  async function forgotPassword() {
    if (!fields.email) return setError('Enter your email first.');
    try {
      await requestPasswordReset(fields.email);
      setError('');
      setNotice('If that account exists, a reset link is on its way.');
    } catch (reason) {
      setError((reason as Error).message);
    }
  }

  const input = {
    bg: colors.grayDarkest,
    border: 'none',
    required: true,
  };
  const title = tfaLoginToken
    ? 'Two-factor authentication'
    : mode === 'signin'
      ? 'Welcome back!'
      : 'Create an account';

  return (
    <Flex
      minH="100dvh"
      align="center"
      justify="center"
      p="4"
      bg={colors.accent}
      bgImage="linear-gradient(135deg, #5865F2 0%, #3B2E8F 100%)"
    >
      <Box
        as="form"
        onSubmit={submit}
        w="full"
        maxW={mode === 'signup' ? '480px' : '440px'}
        p={{ base: '6', sm: '8' }}
        borderRadius="8px"
        bg={colors.grayLight}
        boxShadow="2xl"
      >
        <VStack spacing="1" mb="6" textAlign="center">
          <img src="/talkie-logo.png" alt="Talkie" width="56" height="56" />
          <Heading size="lg" color={colors.white}>
            {title}
          </Heading>
          <Text fontSize="sm" color={colors.textMuted}>
            {mode === 'signin'
              ? "We're so excited to see you again!"
              : 'Join Talkie in a minute.'}
          </Text>
        </VStack>

        {notice ? (
          <Text
            role="status"
            mb="4"
            p="3"
            borderRadius="6px"
            fontSize="sm"
            bg={colors.accentSoft}
          >
            {notice}
          </Text>
        ) : null}

        <VStack spacing="4" align="stretch">
          {tfaLoginToken ? (
            <FormControl isInvalid={Boolean(error)}>
              <FormLabel
                fontSize="xs"
                fontWeight="700"
                textTransform="uppercase"
              >
                Authentication code
              </FormLabel>
              <Input
                {...input}
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                value={fields.tfaToken}
                onChange={set('tfaToken')}
              />
              <FormErrorMessage>{error}</FormErrorMessage>
            </FormControl>
          ) : (
            <>
              {mode === 'signup' ? (
                <>
                  <Flex gap="3">
                    <FormControl>
                      <FormLabel
                        fontSize="xs"
                        fontWeight="700"
                        textTransform="uppercase"
                      >
                        First name
                      </FormLabel>
                      <Input
                        {...input}
                        autoComplete="given-name"
                        value={fields.firstName}
                        onChange={set('firstName')}
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel
                        fontSize="xs"
                        fontWeight="700"
                        textTransform="uppercase"
                      >
                        Last name
                      </FormLabel>
                      <Input
                        {...input}
                        autoComplete="family-name"
                        value={fields.lastName}
                        onChange={set('lastName')}
                      />
                    </FormControl>
                  </Flex>
                  <FormControl>
                    <FormLabel
                      fontSize="xs"
                      fontWeight="700"
                      textTransform="uppercase"
                    >
                      Username
                    </FormLabel>
                    <Input
                      {...input}
                      autoComplete="username"
                      value={fields.username}
                      onChange={set('username')}
                    />
                  </FormControl>
                </>
              ) : null}
              <FormControl>
                <FormLabel
                  fontSize="xs"
                  fontWeight="700"
                  textTransform="uppercase"
                >
                  Email
                </FormLabel>
                <Input
                  {...input}
                  type="email"
                  autoFocus
                  autoComplete="email"
                  value={fields.email}
                  onChange={set('email')}
                />
              </FormControl>
              <FormControl isInvalid={Boolean(error) && mode === 'signin'}>
                <FormLabel
                  fontSize="xs"
                  fontWeight="700"
                  textTransform="uppercase"
                >
                  Password
                </FormLabel>
                <InputGroup>
                  <Input
                    {...input}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={fields.password}
                    onChange={set('password')}
                  />
                  <InputRightElement w="auto" pr="1">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </Button>
                  </InputRightElement>
                </InputGroup>
                {mode === 'signin' ? (
                  <FormErrorMessage>{error}</FormErrorMessage>
                ) : null}
              </FormControl>
              {mode === 'signup' ? (
                <FormControl isInvalid={Boolean(error)}>
                  <FormLabel
                    fontSize="xs"
                    fontWeight="700"
                    textTransform="uppercase"
                  >
                    Confirm password
                  </FormLabel>
                  <Input
                    {...input}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={fields.passwordConfirm}
                    onChange={set('passwordConfirm')}
                  />
                  <FormErrorMessage>{error}</FormErrorMessage>
                </FormControl>
              ) : null}
            </>
          )}

          {mode === 'signin' && !tfaLoginToken ? (
            <Button
              variant="link"
              size="sm"
              alignSelf="flex-start"
              color={colors.accentText}
              onClick={() => void forgotPassword()}
            >
              Forgot your password?
            </Button>
          ) : null}

          <Button type="submit" colorScheme="brand" size="lg" isLoading={busy}>
            {tfaLoginToken
              ? 'Verify'
              : mode === 'signin'
                ? 'Log in'
                : 'Create account'}
          </Button>

          {tfaLoginToken ? (
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                localStorage.removeItem('pending_tfa_login_token');
                setTfaLoginToken('');
                setNotice('');
                setError('');
              }}
            >
              Back to log in
            </Button>
          ) : (
            <>
              <Flex align="center" gap="3">
                <Divider />
                <Text fontSize="xs" color={colors.textMuted}>
                  OR
                </Text>
                <Divider />
              </Flex>
              <Button as="a" href={getGoogleAuthUrl()} variant="outline">
                Continue with Google
              </Button>
              <Text fontSize="sm" color={colors.textMuted}>
                {mode === 'signin'
                  ? 'Need an account? '
                  : 'Already have an account? '}
                <Button
                  variant="link"
                  size="sm"
                  color={colors.accentText}
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setError('');
                    setNotice('');
                  }}
                >
                  {mode === 'signin' ? 'Register' : 'Log in'}
                </Button>
              </Text>
            </>
          )}
        </VStack>
      </Box>
    </Flex>
  );
}
