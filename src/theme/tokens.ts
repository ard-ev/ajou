/** Design tokens from the Aujou design canvas. */
export const colors = {
  night: '#07070C',
  surface: '#141022',
  glass: 'rgba(255,255,255,0.05)',
  glassStrong: 'rgba(255,255,255,0.08)',
  border: 'rgba(255,255,255,0.10)',
  text: '#F4F2FF',
  textSoft: '#C9C3E6',
  textMuted: '#A9A3C4',
  ink: '#0B0A14',
  violet: '#A78BFA',
  violetDeep: '#8B5CF6',
  violetSoft: '#C4B5FD',
  orchid: '#F0ABFC',
  ember: '#FF7A3D',
  emberSoft: '#FFD3BF',
  mint: '#5EEAD4',
  mintSoft: '#B5F5EA',
  pink: '#F472B6',
  pinkSoft: '#F9A8D4',
} as const;

export const moodColors = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'] as const;

export const fonts = {
  display: 'InstrumentSerif_400Regular',
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
} as const;

export const radius = { sm: 16, md: 22, lg: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
