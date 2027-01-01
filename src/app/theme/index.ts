import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export function createAppTheme(dark: boolean) {
  const base = dark ? MD3DarkTheme : MD3LightTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: dark ? '#66BB6A' : '#1B5E43',
      onPrimary: dark ? '#082814' : '#FFFFFF',
      primaryContainer: dark ? '#214B32' : '#DFF2E5',
      onPrimaryContainer: dark ? '#D7F4DD' : '#0F3524',
      secondary: dark ? '#2E7D32' : '#2E7D5B',
      onSecondary: '#FFFFFF',
      secondaryContainer: dark ? '#214B32' : '#DFF2E5',
      onSecondaryContainer: dark ? '#D4EEDB' : '#143A25',
      tertiary: dark ? '#82C7DC' : '#2C7A8B',
      onTertiary: dark ? '#062B34' : '#FFFFFF',
      tertiaryContainer: dark ? '#164653' : '#D9F0F5',
      onTertiaryContainer: dark ? '#C6EAF2' : '#123640',
      background: dark ? '#0F1A17' : '#F6F9F7',
      onBackground: dark ? '#E6F3EC' : '#1F2A24',
      surface: dark ? '#182B24' : '#FFFFFF',
      onSurface: dark ? '#E6F3EC' : '#1F2A24',
      surfaceVariant: dark ? '#24362F' : '#EDF3EE',
      onSurfaceVariant: dark ? '#C2D4C9' : '#536359',
      outline: dark ? '#899A90' : '#74847A',
      outlineVariant: dark ? '#3A4C43' : '#D8E3DB',
      error: dark ? '#FFB4AB' : '#B3261E',
      errorContainer: dark ? '#93000A' : '#F9DEDC',
      onError: dark ? '#690005' : '#FFFFFF',
      elevation: {
        ...base.colors.elevation,
        level0: 'transparent',
        level1: dark ? '#14251F' : '#FAFCFA',
        level2: dark ? '#182B24' : '#FBFDFB',
        level3: dark ? '#1D312A' : '#FFFFFF',
        level4: dark ? '#21362E' : '#FFFFFF',
        level5: dark ? '#263C33' : '#FFFFFF',
      },
    },
  };
}

export type AppTheme = ReturnType<typeof createAppTheme>;
