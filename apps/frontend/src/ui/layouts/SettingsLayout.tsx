import { Box, Button, Flex, IconButton, Text } from '@chakra-ui/react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { signOut } from '../../app/session';
import { CloseIcon } from '../components/icons';

export type SettingsLayoutProps = {
  children: React.ReactNode;
};

/** Full-page settings with a close button that returns to the chat. */
export default function SettingsLayout({ children }: SettingsLayoutProps) {
  const colors = useThemedColors();
  const navigate = useNavigate();

  return (
    <Flex minH="100dvh" bg={colors.grayLight} justify="center">
      <Box
        as="main"
        w="full"
        maxW="820px"
        px={{ base: '4', md: '10' }}
        py="8"
        color={colors.textMain}
      >
        {children}
        <Flex
          mt="10"
          pt="6"
          borderTop="1px solid"
          borderColor={colors.border}
          align="center"
          justify="space-between"
        >
          <Text fontSize="sm" color={colors.textMuted}>
            Signed in on this device
          </Text>
          <Button
            variant="outline"
            colorScheme="red"
            size="sm"
            onClick={() => void signOut()}
          >
            Log out
          </Button>
        </Flex>
      </Box>
      <IconButton
        aria-label="Close settings"
        position="fixed"
        top="4"
        right="4"
        borderRadius="full"
        variant="outline"
        icon={<CloseIcon />}
        onClick={() => navigate('/app')}
      />
    </Flex>
  );
}
