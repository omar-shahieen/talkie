import {
  Flex,
  IconButton,
  Text,
  Tooltip,
  useDisclosure,
} from '@chakra-ui/react';
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { useOpenNav } from '../layouts/MainLayout';
import AppNotificationCenter from './AppNotificationCenter';
import SearchModal from './SearchModal';
import { HashIcon, MenuIcon, SearchIcon, UsersIcon } from './icons';

export default function ChatHeader({
  channelName,
  showMembers,
  onToggleMembers,
}: {
  channelName?: string;
  showMembers: boolean;
  onToggleMembers: () => void;
}) {
  const colors = useThemedColors();
  const navigate = useNavigate();
  const openNav = useOpenNav();
  const search = useDisclosure();
  const { onOpen } = search;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onOpen]);

  return (
    <Flex
      as="header"
      h="48px"
      flexShrink={0}
      align="center"
      gap="2"
      px="3"
      borderBottom="1px solid"
      borderColor={colors.grayDarkest}
      bg={colors.grayLight}
    >
      <IconButton
        aria-label="Open navigation"
        display={{ base: 'inline-flex', md: 'none' }}
        size="sm"
        variant="ghost"
        icon={<MenuIcon boxSize="20px" />}
        onClick={openNav}
      />
      {channelName ? (
        <Flex align="center" gap="2" flex="1" minW={0}>
          <HashIcon boxSize="20px" color={colors.textMuted} />
          <Text as="h1" fontWeight="600" color={colors.white} isTruncated>
            {channelName}
          </Text>
        </Flex>
      ) : (
        <Text as="h1" flex="1" fontWeight="600" color={colors.white}>
          Talkie
        </Text>
      )}
      <Flex
        as="button"
        type="button"
        aria-label="Search messages"
        align="center"
        gap="2"
        px="2"
        h="28px"
        w={{ base: 'auto', md: '180px' }}
        borderRadius="4px"
        bg={colors.grayDarkest}
        color={colors.textMuted}
        fontSize="sm"
        onClick={search.onOpen}
      >
        <SearchIcon boxSize="14px" />
        <Text display={{ base: 'none', md: 'block' }} flex="1" textAlign="left">
          Search
        </Text>
      </Flex>
      <AppNotificationCenter
        onNotificationClick={(notification) => {
          const link = notification.link ?? '';
          const match = link.match(/^\/channels\/([^/]+)\/([^/]+)$/);
          if (match && match[1] !== '@me') {
            navigate(`/servers/${match[1]}/channels/${match[2]}`);
          } else if (link.startsWith('/invite/')) {
            navigate(link);
          } else if (link.startsWith('/channels/@me')) {
            navigate('/settings?tab=friends');
          }
        }}
      />
      {channelName ? (
        <Tooltip label={showMembers ? 'Hide members' : 'Show members'} hasArrow>
          <IconButton
            aria-label={showMembers ? 'Hide members' : 'Show members'}
            aria-pressed={showMembers}
            display={{ base: 'none', lg: 'inline-flex' }}
            size="sm"
            variant="ghost"
            color={showMembers ? colors.white : colors.textMuted}
            icon={<UsersIcon boxSize="20px" />}
            onClick={onToggleMembers}
          />
        </Tooltip>
      ) : null}
      <SearchModal isOpen={search.isOpen} onClose={search.onClose} />
    </Flex>
  );
}
