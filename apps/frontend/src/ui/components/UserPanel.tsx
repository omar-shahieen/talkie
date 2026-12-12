import {
  Box,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Text,
  Tooltip,
  useColorMode,
} from '@chakra-ui/react';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { useAuth } from '../../hooks/useAuth';
import { useWorkspace } from '../../app/workspace';
import { signOut } from '../../app/session';
import type { PresenceStatus } from '../../app/services/member.service';
import UserAvatar, { STATUS_COLORS, STATUS_LABELS } from './UserAvatar';
import { GearIcon, LogOutIcon, MoonIcon, SunIcon } from './icons';

export default function UserPanel() {
  const colors = useThemedColors();
  const user = useAuth();
  const navigate = useNavigate();
  const { myStatus, setMyStatus } = useWorkspace();
  const { colorMode, toggleColorMode } = useColorMode();
  const themeLabel = colorMode === 'dark' ? 'Light theme' : 'Dark theme';

  return (
    <Flex
      align="center"
      gap="1"
      px="2"
      h="56px"
      flexShrink={0}
      bg={colors.grayDark}
    >
      <Menu placement="top-start">
        <MenuButton
          flex="1"
          minW={0}
          textAlign="left"
          borderRadius="4px"
          p="1"
          _hover={{ bg: colors.darkLight }}
        >
          <Flex align="center" gap="2">
            <UserAvatar
              name={user?.name}
              src={user?.avatar ?? undefined}
              status={myStatus}
              ringColor={colors.grayDark}
            />
            <Box minW={0}>
              <Text
                fontSize="sm"
                fontWeight="600"
                color={colors.white}
                isTruncated
              >
                {user?.name ?? '…'}
              </Text>
              <Text fontSize="xs" color={colors.textMuted} isTruncated>
                {STATUS_LABELS[myStatus]}
              </Text>
            </Box>
          </Flex>
        </MenuButton>
        <MenuList>
          {(['online', 'idle', 'dnd', 'offline'] as PresenceStatus[]).map(
            (status) => (
              <MenuItem
                key={status}
                // The api does not allow going straight from DND to idle.
                isDisabled={myStatus === 'dnd' && status === 'idle'}
                icon={
                  <Box
                    boxSize="10px"
                    borderRadius="full"
                    bg={STATUS_COLORS[status]}
                  />
                }
                onClick={() => status !== myStatus && setMyStatus(status)}
              >
                {status === 'offline' ? 'Invisible' : STATUS_LABELS[status]}
                {status === myStatus ? ' ✓' : ''}
              </MenuItem>
            ),
          )}
          <MenuDivider />
          <MenuItem
            icon={<LogOutIcon />}
            color={colors.danger}
            onClick={() => void signOut()}
          >
            Log out
          </MenuItem>
        </MenuList>
      </Menu>
      <Tooltip label={themeLabel} hasArrow>
        <IconButton
          aria-label={themeLabel}
          size="sm"
          variant="ghost"
          icon={
            colorMode === 'dark' ? (
              <SunIcon boxSize="18px" />
            ) : (
              <MoonIcon boxSize="18px" />
            )
          }
          onClick={toggleColorMode}
        />
      </Tooltip>
      <Tooltip label="User settings" hasArrow>
        <IconButton
          aria-label="User settings"
          size="sm"
          variant="ghost"
          icon={<GearIcon boxSize="18px" />}
          onClick={() => navigate('/settings')}
        />
      </Tooltip>
    </Flex>
  );
}
