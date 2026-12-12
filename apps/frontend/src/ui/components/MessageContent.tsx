import { Box, Link, Text } from '@chakra-ui/react';
import React from 'react';
import { useThemedColors } from '../theme/colors';

// Code blocks, inline code, links, bold, italic and @mentions.
const TOKEN =
  /(```[\s\S]+?```|`[^`\n]+`|https?:\/\/[^\s<]+|\*\*[^*\n]+\*\*|\*[^*\n]+\*|@[\w.-]+)/g;

/** Renders message text as React nodes, never as raw HTML. */
export default function MessageContent({
  text,
  myUsername,
}: {
  text: string;
  myUsername?: string;
}) {
  const colors = useThemedColors();

  return (
    <Text
      as="div"
      whiteSpace="pre-wrap"
      wordBreak="break-word"
      lineHeight="1.45"
      color={colors.textMain}
    >
      {text.split(TOKEN).map((part, index) => {
        if (!part) return null;
        // `split` with a capture group puts the matches at odd positions.
        if (index % 2 === 0) return part;

        if (part.startsWith('```')) {
          return (
            <Box
              as="pre"
              key={index}
              my="1"
              p="2"
              borderRadius="6px"
              bg={colors.grayDarkest}
              overflowX="auto"
              fontSize="13px"
            >
              <code>{part.slice(3, -3).replace(/^\n/, '')}</code>
            </Box>
          );
        }
        if (part.startsWith('`')) {
          return (
            <Box
              as="code"
              key={index}
              px="4px"
              borderRadius="3px"
              bg={colors.grayDarkest}
              fontSize="13px"
            >
              {part.slice(1, -1)}
            </Box>
          );
        }
        if (part.startsWith('http')) {
          return (
            <Link key={index} href={part} isExternal color={colors.accentText}>
              {part}
            </Link>
          );
        }
        if (part.startsWith('**'))
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('*'))
          return <em key={index}>{part.slice(1, -1)}</em>;

        const mine =
          myUsername &&
          part.slice(1).toLowerCase() === myUsername.toLowerCase();
        return (
          <Box
            as="span"
            key={index}
            px="2px"
            borderRadius="3px"
            fontWeight="500"
            color={colors.accentText}
            bg={mine ? colors.accentSoft : 'transparent'}
          >
            {part}
          </Box>
        );
      })}
    </Text>
  );
}
