import { Box, Flex, Text } from '@chakra-ui/react';
import React from 'react';
import { useThemedColors } from '../theme/colors';
import { useWorkspace } from '../../app/workspace';
import type { Member } from '../../app/services/member.service';
import UserAvatar from './UserAvatar';
import { CrownIcon } from './icons';

export default function MemberList() {
  const colors = useThemedColors();
  const { members } = useWorkspace();
  const sorted = [...members].sort((a, b) => a.name.localeCompare(b.name));
  const groups: [string, Member[]][] = [
    ['Online', sorted.filter((member) => member.status !== 'offline')],
    ['Offline', sorted.filter((member) => member.status === 'offline')],
  ];

  return (
    <Box
      as="aside"
      aria-label="Members"
      w="240px"
      flexShrink={0}
      overflowY="auto"
      bg={colors.grayMedium}
      px="2"
      py="3"
    >
      {groups.map(([label, group]) =>
        group.length ? (
          <Box key={label} mb="4">
            <Text
              px="2"
              mb="1"
              fontSize="12px"
              fontWeight="700"
              textTransform="uppercase"
              letterSpacing="0.04em"
              color={colors.textMuted}
            >
              {label} — {group.length}
            </Text>
            {group.map((member) => (
              <Flex
                key={member.id}
                align="center"
                gap="3"
                px="2"
                py="1.5"
                borderRadius="4px"
                opacity={label === 'Offline' ? 0.55 : 1}
                _hover={{ bg: colors.darkLight, opacity: 1 }}
                title={`@${member.username}`}
              >
                <UserAvatar
                  name={member.name}
                  src={member.avatar}
                  status={label === 'Offline' ? undefined : member.status}
                  ringColor={colors.grayMedium}
                />
                <Box minW={0}>
                  <Flex align="center" gap="1">
                    <Text
                      fontSize="sm"
                      fontWeight="500"
                      color={colors.textMain}
                      isTruncated
                    >
                      {member.name}
                    </Text>
                    {member.isOwner ? (
                      <CrownIcon
                        color={colors.warning}
                        aria-label="Server owner"
                      />
                    ) : null}
                  </Flex>
                  {member.roles.length ? (
                    <Text fontSize="xs" color={colors.textMuted} isTruncated>
                      {member.roles.join(', ')}
                    </Text>
                  ) : null}
                </Box>
              </Flex>
            ))}
          </Box>
        ) : null,
      )}
    </Box>
  );
}
