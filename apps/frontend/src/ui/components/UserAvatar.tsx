import { Avatar, AvatarBadge, AvatarProps } from '@chakra-ui/react';
import React from 'react';
import type { PresenceStatus } from '../../app/services/member.service';

export const STATUS_COLORS: Record<PresenceStatus, string> = {
  online: '#23A55A',
  idle: '#F0B232',
  dnd: '#F23F43',
  offline: '#80848E',
};

export const STATUS_LABELS: Record<PresenceStatus, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  offline: 'Offline',
};

const PALETTE = [
  '#5865F2',
  '#3BA55D',
  '#C27C0E',
  '#D83C3E',
  '#9B59B6',
  '#0E7C86',
  '#C2427A',
];

export function colorFor(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

type Props = Omit<AvatarProps, 'src'> & {
  src?: string | null;
  status?: PresenceStatus;
  /** Background behind the status dot, to cut it out of the avatar. */
  ringColor?: string;
};

export default function UserAvatar({
  status,
  ringColor,
  name,
  src,
  ...rest
}: Props) {
  return (
    <Avatar
      size="sm"
      name={name}
      src={src || undefined}
      bg={src ? undefined : colorFor(name)}
      color="white"
      flexShrink={0}
      {...rest}
    >
      {status ? (
        <AvatarBadge
          boxSize="12px"
          borderWidth="2.5px"
          bg={STATUS_COLORS[status]}
          borderColor={ringColor}
          title={STATUS_LABELS[status]}
        />
      ) : null}
    </Avatar>
  );
}
