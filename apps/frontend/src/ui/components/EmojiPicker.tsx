import {
  IconButton,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Portal,
  SimpleGrid,
  useDisclosure,
} from '@chakra-ui/react';
import React from 'react';
import { useThemedColors } from '../theme/colors';

const EMOJIS = [
  '👍',
  '👎',
  '❤️',
  '🔥',
  '🎉',
  '👀',
  '✅',
  '❌',
  '😀',
  '😂',
  '🤣',
  '😊',
  '😍',
  '😎',
  '🤔',
  '😅',
  '😭',
  '😡',
  '😴',
  '🤯',
  '🥳',
  '😬',
  '🙄',
  '😉',
  '👏',
  '🙌',
  '🙏',
  '💪',
  '🤝',
  '👋',
  '💯',
  '✨',
  '🚀',
  '💡',
  '📌',
  '🐛',
  '☕',
  '🍕',
  '🎮',
  '🎵',
];

export default function EmojiPicker({
  onSelect,
  label,
  icon,
  size = 'sm',
}: {
  onSelect: (emoji: string) => void;
  label: string;
  icon: React.ReactElement;
  size?: 'xs' | 'sm';
}) {
  const colors = useThemedColors();
  const { isOpen, onToggle, onClose } = useDisclosure();

  return (
    <Popover isOpen={isOpen} onClose={onClose} placement="top-end" isLazy>
      <PopoverTrigger>
        <IconButton
          aria-label={label}
          title={label}
          icon={icon}
          size={size}
          variant="ghost"
          onClick={onToggle}
        />
      </PopoverTrigger>
      <Portal>
        <PopoverContent
          w="304px"
          bg={colors.floating}
          borderColor={colors.border}
        >
          <PopoverBody>
            <SimpleGrid columns={8} spacing="1">
              {EMOJIS.map((emoji) => (
                <IconButton
                  key={emoji}
                  aria-label={emoji}
                  size="sm"
                  variant="ghost"
                  fontSize="20px"
                  icon={<span>{emoji}</span>}
                  onClick={() => {
                    onSelect(emoji);
                    onClose();
                  }}
                />
              ))}
            </SimpleGrid>
          </PopoverBody>
        </PopoverContent>
      </Portal>
    </Popover>
  );
}
