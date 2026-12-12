import {
  Box,
  Divider,
  Flex,
  Tooltip,
  useDisclosure,
  VStack,
} from '@chakra-ui/react';
import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { useWorkspace } from '../../app/workspace';
import { colorFor } from './UserAvatar';
import { PlusIcon } from './icons';
import AddServerModal from './AddServerModal';

function RailButton({
  label,
  active,
  onClick,
  bg,
  activeBg,
  color,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  bg: string;
  activeBg: string;
  color: string;
  children: React.ReactNode;
}) {
  const colors = useThemedColors();
  return (
    <Flex position="relative" w="full" justify="center" role="group">
      <Box
        position="absolute"
        left="0"
        top="50%"
        transform="translateY(-50%)"
        w="4px"
        h={active ? '40px' : '0px'}
        bg={colors.white}
        borderRightRadius="full"
        transition="height 0.15s"
        _groupHover={{ h: active ? '40px' : '20px' }}
      />
      <Tooltip label={label} placement="right" hasArrow>
        <Flex
          as="button"
          type="button"
          aria-label={label}
          aria-current={active ? 'page' : undefined}
          onClick={onClick}
          boxSize="48px"
          align="center"
          justify="center"
          fontWeight="600"
          fontSize="md"
          overflow="hidden"
          borderRadius={active ? '16px' : '24px'}
          bg={active ? activeBg : bg}
          color={active ? 'white' : color}
          transition="all 0.15s"
          _hover={{ borderRadius: '16px', bg: activeBg, color: 'white' }}
        >
          {children}
        </Flex>
      </Tooltip>
    </Flex>
  );
}

function initials(name = '?') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');
}

export default function ServerRail() {
  const colors = useThemedColors();
  const navigate = useNavigate();
  const { serverId } = useParams<{ serverId?: string }>();
  const { servers } = useWorkspace();
  const addServer = useDisclosure();

  return (
    <VStack
      as="nav"
      aria-label="Servers"
      w="72px"
      h="100%"
      py="3"
      spacing="2"
      bg={colors.grayDarkest}
      overflowY="auto"
      sx={{
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
      }}
    >
      <RailButton
        label="Home"
        active={!serverId}
        onClick={() => navigate('/app')}
        bg={colors.grayLight}
        activeBg={colors.accent}
        color={colors.textMain}
      >
        <img src="/talkie-logo.png" alt="" width="48" height="48" />
      </RailButton>
      <Divider
        w="32px"
        borderColor={colors.borderStrong}
        borderBottomWidth="2px"
      />

      {servers?.map((server) => (
        <RailButton
          key={server.id}
          label={server.name || 'Server'}
          active={server.id === serverId}
          onClick={() => navigate(`/servers/${server.id}`)}
          bg={colors.grayLight}
          activeBg={colorFor(server.name)}
          color={colors.textMain}
        >
          {server.icon ? (
            <img src={server.icon} alt="" width="48" height="48" />
          ) : (
            initials(server.name)
          )}
        </RailButton>
      ))}

      <RailButton
        label="Add a server"
        onClick={addServer.onOpen}
        bg={colors.grayLight}
        activeBg={colors.success}
        color={colors.success}
      >
        <PlusIcon boxSize="22px" />
      </RailButton>

      <AddServerModal isOpen={addServer.isOpen} onClose={addServer.onClose} />
    </VStack>
  );
}
