export const colors = {
  black: '#000000',
  white: '#ffffff',

  primary: {
    50: '#EEF2FF',
    100: '#E0E7FF',
    200: '#C7D2FE',
    300: '#A5B4FC',
    400: '#818CF8',
    500: '#6366F1',
    600: '#4F46E5',
    700: '#4338CA',
    800: '#3730A3',
    900: '#312E81',
    950: '#1E1B4E',
  },

  secondary: {
    50: '#F0F4F8',
    100: '#D9E2EC',
    200: '#BCCCDC',
    300: '#9FB3C8',
    400: '#829AB1',
    500: '#627D98',
    600: '#486581',
    700: '#334E68',
    800: '#243B53',
    900: '#102A43',
    950: '#0A1929',
  },

  grey: {
    50: '#f9f9f9',
    100: '#efefef',
    200: '#dcdcdc',
    300: '#bdbdbd',
    400: '#989898',
    500: '#7c7c7c',
    600: '#656565',
    700: '#525252',
    800: '#464646',
    900: '#3d3d3d',
    950: '#262626',
  },

  neutral: {
    500: '#f8f4ec',
    600: '#F5F1E9',
    700: '#e8e0d4',
  },

  semantic: {
    error: '#D32F2F',
    success: '#22C55E',
    warning: '#FFA000',
    info: '#4F46E5',
  },

  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
    950: '#450A0A',
  },

  success: '#22C55E',
  warning: '#FFA000',
  info: '#4F46E5',
} as const;

export const lightTheme = {
  background: colors.white,
  backgroundAlt: colors.primary[50],
  backgroundSand: colors.neutral[600],
  surface: colors.grey[50],
  text: colors.grey[800],
  textSecondary: colors.grey[600],
  textGreen: colors.primary[600],
  link: colors.primary[600],
  border: 'rgba(0, 0, 0, 0.1)',
  buttonBackground: colors.grey[200],
  buttonText: colors.black,
  card: colors.white,
  cardBorder: colors.grey[200],
} as const;

export const darkTheme = {
  background: colors.grey[950],
  backgroundAlt: colors.grey[900],
  backgroundSand: colors.grey[800],
  surface: colors.grey[900],
  text: colors.grey[100],
  textSecondary: colors.grey[400],
  textGreen: colors.primary[400],
  link: colors.primary[400],
  border: 'rgba(255, 255, 255, 0.1)',
  buttonBackground: colors.grey[800],
  buttonText: colors.white,
  card: colors.grey[900],
  cardBorder: colors.grey[700],
} as const;

export type Theme = typeof lightTheme;
