import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

const lightColors = {
  primary: '#1565C0',
  primaryContainer: '#D1E4FF',
  secondary: '#546E7A',
  secondaryContainer: '#CFD8DC',
  tertiary: '#7E57C2',
  tertiaryContainer: '#EDE7F6',
  surface: '#FFFFFF',
  surfaceVariant: '#E3E3E3',
  background: '#F5F5F5',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onPrimary: '#FFFFFF',
  onPrimaryContainer: '#001D36',
  onSecondary: '#FFFFFF',
  onSecondaryContainer: '#0D1D26',
  onTertiary: '#FFFFFF',
  onTertiaryContainer: '#1E003E',
  onSurface: '#1A1C1E',
  onSurfaceVariant: '#42474E',
  onError: '#FFFFFF',
  onErrorContainer: '#410002',
  onBackground: '#1A1C1E',
  outline: '#72787E',
  outlineVariant: '#C2C7CE',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#2F3033',
  inverseOnSurface: '#F1F0F4',
  inversePrimary: '#9ECAFF',
};

const darkColors = {
  primary: '#9ECAFF',
  primaryContainer: '#00497D',
  secondary: '#B0BEC5',
  secondaryContainer: '#37474F',
  tertiary: '#B39DDB',
  tertiaryContainer: '#512DA8',
  surface: '#1A1C1E',
  surfaceVariant: '#42474E',
  background: '#121212',
  error: '#FFB4AB',
  errorContainer: '#93000A',
  onPrimary: '#003258',
  onPrimaryContainer: '#D1E4FF',
  onSecondary: '#1F333D',
  onSecondaryContainer: '#CFD8DC',
  onTertiary: '#2D1551',
  onTertiaryContainer: '#EDE7F6',
  onSurface: '#E3E2E6',
  onSurfaceVariant: '#C2C7CE',
  onError: '#690005',
  onErrorContainer: '#FFDAD6',
  onBackground: '#E3E2E6',
  outline: '#8C9198',
  outlineVariant: '#42474E',
  shadow: '#000000',
  scrim: '#000000',
  inverseSurface: '#E3E2E6',
  inverseOnSurface: '#2F3033',
  inversePrimary: '#0061A4',
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...lightColors,
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...darkColors,
  },
};

export type AppTheme = typeof lightTheme;
