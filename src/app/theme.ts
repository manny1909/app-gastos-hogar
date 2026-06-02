import { MD3LightTheme } from 'react-native-paper';

export const appTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#176B55',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D8F2E6',
    onPrimaryContainer: '#062018',
    secondary: '#6C5A1F',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#F5E5A8',
    onSecondaryContainer: '#211A03',
    tertiary: '#365D7D',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#D4E9FF',
    onTertiaryContainer: '#071E31',
    background: '#FAFBF8',
    onBackground: '#1A1C19',
    surface: '#FFFFFF',
    onSurface: '#1A1C19',
    surfaceVariant: '#DEE5DD',
    onSurfaceVariant: '#424940',
    outline: '#727970',
    error: '#BA1A1A',
  },
};

export type AppTheme = typeof appTheme;
