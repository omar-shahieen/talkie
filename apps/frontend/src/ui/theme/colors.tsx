import { useColorMode } from '@chakra-ui/react';

export const colors = {
  // `white` and `dark` mean "strongest text" in the current mode.
  white: '#F2F3F5',
  primary: '#5865F2',
  dark: '#F2F3F5',
  darkLight: '#3A3C43',
  darkMedium: '#2B2D31',
  darker: '#232428',

  lightGray: '#B5BAC1',
  grayLight: '#313338', // chat surface
  grayMedium: '#2B2D31', // sidebars
  grayDark: '#232428', // user panel
  grayDarkest: '#1E1F22', // server rail

  textMain: '#DBDEE1',
  textDim: '#B5BAC1',
  textMuted: '#949BA4',
  bgMain: '#313338',

  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  surfaceElevated: '#2B2D31',
  floating: '#111214',
  inputBg: '#383A40',
  accent: '#5865F2',
  accentHover: '#4752C4',
  accentText: '#A5ADFF',
  accentSoft: 'rgba(88, 101, 242, 0.18)',
  danger: '#F23F43',
  success: '#23A55A',
  warning: '#F0B232',
  glassBg: '#313338',
  messageHover: 'rgba(0, 0, 0, 0.12)',
};

export const lightColors: typeof colors = {
  white: '#060607',
  primary: '#5865F2',
  dark: '#060607',
  darkLight: '#DFE1E5',
  darkMedium: '#FFFFFF',
  darker: '#EBEDEF',

  lightGray: '#4E5058',
  grayLight: '#FFFFFF',
  grayMedium: '#F2F3F5',
  grayDark: '#EBEDEF',
  grayDarkest: '#E3E5E8',

  textMain: '#2E3338',
  textDim: '#4E5058',
  textMuted: '#5C5E66',
  bgMain: '#FFFFFF',

  border: 'rgba(6, 6, 7, 0.1)',
  borderStrong: 'rgba(6, 6, 7, 0.2)',
  surfaceElevated: '#FFFFFF',
  floating: '#FFFFFF',
  inputBg: '#EBEDEF',
  accent: '#5865F2',
  accentHover: '#4752C4',
  accentText: '#3C45A5',
  accentSoft: 'rgba(88, 101, 242, 0.12)',
  danger: '#DA373C',
  success: '#1A8548',
  warning: '#B97A0B',
  glassBg: '#FFFFFF',
  messageHover: 'rgba(6, 6, 7, 0.04)',
};

export function useThemedColors() {
  const { colorMode } = useColorMode();
  return colorMode === 'dark' ? colors : lightColors;
}
