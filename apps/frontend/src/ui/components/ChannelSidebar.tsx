import {
  Box,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuDivider,
  MenuItem,
  MenuList,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  useDisclosure,
} from '@chakra-ui/react';
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useThemedColors } from '../theme/colors';
import { Channel, useWorkspace } from '../../app/workspace';
import { useAuth } from '../../hooks/useAuth';
import {
  createChannel,
  deleteChannel,
  renameChannel,
} from '../../app/services/channel.service';
import {
  deleteServer,
  leaveServer,
  renameServer,
} from '../../app/services/server.service';
import {
  ChevronDownIcon,
  GearIcon,
  HashIcon,
  LogOutIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  UserPlusIcon,
  VolumeIcon,
} from './icons';
import { ConfirmDialog, PromptDialog } from './dialogs';
import InviteModal from './InviteModal';
import UserPanel from './UserPanel';

type Dialog =
  | { kind: 'create-channel' }
  | { kind: 'rename-channel'; channel: Channel }
  | { kind: 'delete-channel'; channel: Channel }
  | { kind: 'rename-server' }
  | { kind: 'delete-server' }
  | { kind: 'leave-server' };

/** Channel names are lowercase and dash-separated, like #study-hall. */
const slugify = (value: string) => value.toLowerCase().replace(/\s+/g, '-');

export default function ChannelSidebar() {
  const colors = useThemedColors();
  const navigate = useNavigate();
  const user = useAuth();
  const { serverId, channelId } = useParams<{
    serverId?: string;
    channelId?: string;
  }>();
  const { server, servers, channels, reloadChannels, reloadServers } =
    useWorkspace();
  const invite = useDisclosure();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const isOwner = Boolean(server && server.ownerId === user?.id);

  async function afterServerGone() {
    await reloadServers();
    navigate('/app');
  }

  return (
    <Flex
      as="nav"
      aria-label="Channels"
      direction="column"
      w="240px"
      h="100%"
      bg={colors.grayMedium}
    >
      {server ? (
        <Menu matchWidth>
          <MenuButton
            h="48px"
            flexShrink={0}
            px="4"
            textAlign="left"
            borderBottom="1px solid"
            borderColor={colors.grayDarkest}
            _hover={{ bg: colors.darkLight }}
          >
            <Flex align="center" justify="space-between" gap="2">
              <Text fontWeight="600" color={colors.white} isTruncated>
                {server.name}
              </Text>
              <ChevronDownIcon />
            </Flex>
          </MenuButton>
          <MenuList>
            {isOwner ? (
              <>
                <MenuItem icon={<UserPlusIcon />} onClick={invite.onOpen}>
                  Invite people
                </MenuItem>
                <MenuItem
                  icon={<PlusIcon />}
                  onClick={() => setDialog({ kind: 'create-channel' })}
                >
                  Create channel
                </MenuItem>
                <MenuItem
                  icon={<PencilIcon />}
                  onClick={() => setDialog({ kind: 'rename-server' })}
                >
                  Rename server
                </MenuItem>
                <MenuDivider />
                <MenuItem
                  icon={<TrashIcon />}
                  color={colors.danger}
                  onClick={() => setDialog({ kind: 'delete-server' })}
                >
                  Delete server
                </MenuItem>
              </>
            ) : (
              <MenuItem
                icon={<LogOutIcon />}
                color={colors.danger}
                onClick={() => setDialog({ kind: 'leave-server' })}
              >
                Leave server
              </MenuItem>
            )}
          </MenuList>
        </Menu>
      ) : (
        <Flex
          h="48px"
          flexShrink={0}
          px="4"
          align="center"
          borderBottom="1px solid"
          borderColor={colors.grayDarkest}
        >
          <Text fontWeight="600" color={colors.white}>
            Talkie
          </Text>
        </Flex>
      )}

      <Box flex="1" overflowY="auto" px="2" py="3">
        {!serverId ? (
          <Text fontSize="sm" color={colors.textMuted} px="2">
            {servers?.length
              ? 'Pick a server on the left.'
              : 'Your servers will show up here.'}
          </Text>
        ) : !channels ? (
          <Stack spacing="2">
            {[1, 2, 3].map((row) => (
              <Skeleton key={row} h="30px" borderRadius="4px" />
            ))}
          </Stack>
        ) : (
          <>
            <Flex align="center" justify="space-between" px="2" mb="1">
              <Text
                fontSize="12px"
                fontWeight="700"
                textTransform="uppercase"
                letterSpacing="0.04em"
                color={colors.textMuted}
              >
                Channels
              </Text>
              {isOwner ? (
                <Tooltip label="Create channel" hasArrow>
                  <IconButton
                    aria-label="Create channel"
                    icon={<PlusIcon />}
                    size="xs"
                    variant="ghost"
                    onClick={() => setDialog({ kind: 'create-channel' })}
                  />
                </Tooltip>
              ) : null}
            </Flex>
            {channels.map((channel) => {
              const active = channel.id === channelId;
              const Icon =
                channel.type === 'SERVER_VOICE' ? VolumeIcon : HashIcon;
              const strong = active || channel.hasUnread;
              return (
                <Flex
                  key={channel.id}
                  role="group"
                  position="relative"
                  align="center"
                  borderRadius="4px"
                  mb="2px"
                  bg={active ? colors.darkLight : 'transparent'}
                  color={strong ? colors.white : colors.textMuted}
                  _hover={{ bg: colors.darkLight, color: colors.white }}
                >
                  {channel.hasUnread && !active ? (
                    <Box
                      position="absolute"
                      left="-8px"
                      w="4px"
                      h="8px"
                      bg={colors.white}
                      borderRightRadius="full"
                    />
                  ) : null}
                  <Flex
                    as="button"
                    type="button"
                    flex="1"
                    minW={0}
                    align="center"
                    gap="2"
                    px="2"
                    py="6px"
                    aria-current={active ? 'page' : undefined}
                    onClick={() =>
                      navigate(`/servers/${serverId}/channels/${channel.id}`)
                    }
                  >
                    <Icon boxSize="18px" color={colors.textMuted} />
                    <Text isTruncated fontWeight={strong ? 600 : 500}>
                      {channel.name}
                    </Text>
                  </Flex>
                  {isOwner ? (
                    <Menu placement="bottom-end">
                      <MenuButton
                        as={IconButton}
                        aria-label={`Settings for ${channel.name}`}
                        icon={<GearIcon />}
                        size="xs"
                        variant="unstyled"
                        display="flex"
                        mr="1"
                        opacity={{ base: 1, md: 0 }}
                        _groupHover={{ opacity: 1 }}
                        _focusVisible={{ opacity: 1 }}
                      />
                      <MenuList color={colors.textMain}>
                        <MenuItem
                          icon={<PencilIcon />}
                          onClick={() =>
                            setDialog({ kind: 'rename-channel', channel })
                          }
                        >
                          Rename channel
                        </MenuItem>
                        <MenuItem
                          icon={<TrashIcon />}
                          color={colors.danger}
                          onClick={() =>
                            setDialog({ kind: 'delete-channel', channel })
                          }
                        >
                          Delete channel
                        </MenuItem>
                      </MenuList>
                    </Menu>
                  ) : null}
                </Flex>
              );
            })}
            {!channels.length ? (
              <Text fontSize="sm" color={colors.textMuted} px="2">
                No channels you can see yet.
              </Text>
            ) : null}
          </>
        )}
      </Box>

      <UserPanel />

      {server ? (
        <InviteModal
          isOpen={invite.isOpen}
          onClose={invite.onClose}
          serverId={server.id}
          serverName={server.name ?? 'this server'}
        />
      ) : null}

      <PromptDialog
        isOpen={dialog?.kind === 'create-channel'}
        onClose={close}
        title="Create channel"
        label="Channel name"
        submitLabel="Create channel"
        onSubmit={async (name) => {
          const created = await createChannel({
            name: slugify(name),
            serverId: serverId!,
          });
          await reloadChannels();
          navigate(`/servers/${serverId}/channels/${created.id}`);
        }}
      />
      <PromptDialog
        isOpen={dialog?.kind === 'rename-channel'}
        onClose={close}
        title="Rename channel"
        label="Channel name"
        initialValue={
          dialog?.kind === 'rename-channel' ? dialog.channel.name : ''
        }
        submitLabel="Save"
        onSubmit={async (name) => {
          if (dialog?.kind !== 'rename-channel') return;
          await renameChannel(dialog.channel.id, slugify(name));
          await reloadChannels();
        }}
      />
      <PromptDialog
        isOpen={dialog?.kind === 'rename-server'}
        onClose={close}
        title="Rename server"
        label="Server name"
        initialValue={server?.name}
        submitLabel="Save"
        onSubmit={async (name) => {
          await renameServer(serverId!, name);
          await reloadServers();
        }}
      />
      <ConfirmDialog
        isOpen={dialog?.kind === 'delete-channel'}
        onClose={close}
        title="Delete channel"
        confirmLabel="Delete channel"
        onConfirm={async () => {
          if (dialog?.kind !== 'delete-channel') return;
          await deleteChannel(dialog.channel.id);
          await reloadChannels();
          if (dialog.channel.id === channelId) navigate(`/servers/${serverId}`);
        }}
      >
        Delete #{dialog?.kind === 'delete-channel' ? dialog.channel.name : ''}{' '}
        and its messages? This cannot be undone.
      </ConfirmDialog>
      <ConfirmDialog
        isOpen={dialog?.kind === 'delete-server'}
        onClose={close}
        title="Delete server"
        confirmLabel="Delete server"
        onConfirm={async () => {
          await deleteServer(serverId!, user!.id!);
          await afterServerGone();
        }}
      >
        Delete {server?.name} for everyone? This cannot be undone.
      </ConfirmDialog>
      <ConfirmDialog
        isOpen={dialog?.kind === 'leave-server'}
        onClose={close}
        title="Leave server"
        confirmLabel="Leave server"
        onConfirm={async () => {
          await leaveServer(serverId!, user!.id!);
          await afterServerGone();
        }}
      >
        Leave {server?.name}? You will need a new invite to come back.
      </ConfirmDialog>
    </Flex>
  );
}
