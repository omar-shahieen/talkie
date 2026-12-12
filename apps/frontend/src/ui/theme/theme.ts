import { extendTheme } from '@chakra-ui/react';
import { colors, lightColors } from './colors';

const font = `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI Variable", "Segoe UI", Roboto, sans-serif`;

/** Surface colors that Chakra's own component styles need, per color mode. */
const cssVars = (palette: typeof colors, tooltip: string) => ({
  '--talkie-bg': palette.grayLight,
  '--talkie-text': palette.textMain,
  '--talkie-floating': palette.floating,
  '--talkie-tooltip': tooltip,
});

export const theme = extendTheme({
  config: { initialColorMode: 'dark', useSystemColorMode: false },
  fonts: { heading: font, body: font },
  colors: {
    brand: {
      50: '#EEF0FF',
      100: '#DEE0FC',
      200: '#C9CDFB',
      300: '#A5ADFF',
      400: '#7983F5',
      500: '#5865F2',
      600: '#4752C4',
      700: '#3C45A5',
      800: '#313878',
      900: '#282E60',
    },
  },
  components: {
    Button: {
      baseStyle: { borderRadius: '6px', fontWeight: 500 },
    },
    Input: { defaultProps: { focusBorderColor: 'brand.500' } },
    Textarea: { defaultProps: { focusBorderColor: 'brand.500' } },
    Modal: {
      baseStyle: {
        overlay: { bg: 'blackAlpha.700' },
        dialog: { borderRadius: '12px', bg: 'var(--talkie-bg)' },
      },
    },
    Menu: {
      baseStyle: {
        list: {
          borderRadius: '8px',
          p: '6px',
          minW: '200px',
          boxShadow: 'xl',
          bg: 'var(--talkie-floating)',
          zIndex: 20,
        },
        item: {
          borderRadius: '4px',
          fontSize: 'sm',
          bg: 'transparent',
          _hover: { bg: 'brand.500', color: 'white' },
          _focus: { bg: 'brand.500', color: 'white' },
        },
      },
    },
    Tooltip: {
      baseStyle: {
        borderRadius: '6px',
        px: '10px',
        py: '6px',
        fontSize: '13px',
        fontWeight: 600,
        bg: 'var(--talkie-tooltip)',
        color: 'white',
        '--popper-arrow-bg': 'var(--talkie-tooltip)',
      },
    },
  },
  styles: {
    global: (props: { colorMode: string }) => ({
      ':root':
        props.colorMode === 'dark'
          ? cssVars(colors, colors.floating)
          : cssVars(lightColors, '#2E3338'),
      'html, body, #root': { height: '100%' },
      body: { bg: 'var(--talkie-bg)', color: 'var(--talkie-text)' },
      ':focus-visible': { outline: '2px solid #5865F2', outlineOffset: '1px' },
    }),
  },
});
