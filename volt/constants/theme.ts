export const COLORS = {
  bg: '#0D0F12',
  surface: '#161920',
  surfaceAlt: '#1E2129',
  border: '#2A2D35',
  textPrimary: '#E8E9EC',
  textSecondary: '#9B9DA3',
  textMuted: '#6B6D73',
  amber: '#D4922B',
  amberLight: '#E8A940',
  blue: '#4A6FA5',
  blueLight: '#6B8FC5',
  teal: '#3A8A7D',
  tealLight: '#4FAFA0',
  red: '#C45252',
  redLight: '#D47272',
} as const;

export const TIER_COLORS = {
  negative: COLORS.teal,
  cheap: COLORS.blue,
  average: COLORS.textMuted,
  expensive: COLORS.amber,
  'very-expensive': COLORS.red,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const;

export const FONT_SIZE = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  '2xl': 28,
  '3xl': 40,
  '4xl': 56,
} as const;

export const DEFAULT_TIER_THRESHOLDS = {
  cheap: 50,
  average: 100,
  expensive: 150,
} as const;
