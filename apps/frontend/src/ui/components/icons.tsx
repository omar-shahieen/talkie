import { createIcon } from '@chakra-ui/react';
import React from 'react';

const line = (displayName: string, paths: string) =>
  createIcon({
    displayName,
    viewBox: '0 0 24 24',
    path: (
      <path
        d={paths}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  });

export const HashIcon = line('Hash', 'M5 9h15M4 15h15M10 3L8 21M16 3l-2 18');
export const VolumeIcon = line(
  'Volume',
  'M11 5L6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
);
export const UsersIcon = line(
  'Users',
  'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8M22 20v-2a4 4 0 00-3-3.87M16 2.13a4 4 0 010 7.75',
);
export const MenuIcon = line('Menu', 'M3 6h18M3 12h18M3 18h18');
export const SearchIcon = line(
  'Search',
  'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35',
);
export const PlusIcon = line('Plus', 'M12 5v14M5 12h14');
export const CompassIcon = line(
  'Compass',
  'M12 22a10 10 0 100-20 10 10 0 000 20zM16 8l-2 6-6 2 2-6 6-2z',
);
export const GearIcon = line(
  'Gear',
  'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.34 1.88l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-2.88 1.2V21a2 2 0 11-4 0v-.09a1.7 1.7 0 00-2.9-1.2l-.05.06a2 2 0 11-2.83-2.83l.06-.06A1.7 1.7 0 003.09 14H3a2 2 0 110-4h.09a1.7 1.7 0 001.2-2.9l-.06-.05a2 2 0 112.83-2.83l.06.06A1.7 1.7 0 0010 3.09V3a2 2 0 114 0v.09a1.7 1.7 0 002.9 1.2l.05-.06a2 2 0 112.83 2.83l-.06.06A1.7 1.7 0 0020.91 10H21a2 2 0 110 4h-.09a1.7 1.7 0 00-1.51 1z',
);
export const SmileIcon = line(
  'Smile',
  'M12 22a10 10 0 100-20 10 10 0 000 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
);
export const ReplyIcon = line('Reply', 'M9 17l-5-5 5-5M4 12h11a5 5 0 015 5v2');
export const ThreadIcon = line(
  'Thread',
  'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10zM8 8h8M8 12h5',
);
export const PencilIcon = line(
  'Pencil',
  'M17 3a2.83 2.83 0 014 4L7.5 20.5 2 22l1.5-5.5L17 3z',
);
export const TrashIcon = line(
  'Trash',
  'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5',
);
export const SendIcon = line('Send', 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z');
export const PaperclipIcon = line(
  'Paperclip',
  'M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48',
);
export const CloseIcon = line('Close', 'M18 6L6 18M6 6l12 12');
export const SunIcon = line(
  'Sun',
  'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
);
export const MoonIcon = line(
  'Moon',
  'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
);
export const ChevronDownIcon = line('ChevronDown', 'M6 9l6 6 6-6');
export const UserPlusIcon = line(
  'UserPlus',
  'M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8M20 8v6M23 11h-6',
);
export const LogOutIcon = line(
  'LogOut',
  'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
);
export const FileIcon = line(
  'File',
  'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zM14 2v6h6',
);
export const CrownIcon = line(
  'Crown',
  'M3 18h18M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7z',
);
