import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

export function createAppTheme(dark: boolean) {
  const base = dark ? MD3DarkTheme : MD3LightTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      primary: dark ? '#66BB6A' : '#1B5E43',
      onPrimary: dark ? '#082814' : '#FFFFFF',
      primaryContainer: dark ? '#214B32' : '#E8F5EC',
      onPrimaryContainer: dark ? '#D7F4DD' : '#153B28',
      secondary: dark ? '#8CCF9E' : '#4CAF77',
      onSecondary: dark ? '#0B2E1A' : '#FFFFFF',
      secondaryContainer: dark ? '#244D35' : '#D8F0DF',
      onSecondaryContainer: dark ? '#D4EEDB' : '#183A25',
      tertiary: dark ? '#82C7DC' : '#2C7A8B',
      onTertiary: dark ? '#062B34' : '#FFFFFF',
      tertiaryContainer: dark ? '#164653' : '#D9F0F5',
      onTertiaryContainer: dark ? '#C6EAF2' : '#123640',
      background: dark ? '#0F1A17' : '#F7FAF8',
      onBackground: dark ? '#E6F3EC' : '#263238',
      surface: dark ? '#182824' : '#FFFFFF',
      onSurface: dark ? '#E6F3EC' : '#263238',
      surfaceVariant: dark ? '#24362F' : '#E8F0EA',
      onSurfaceVariant: dark ? '#C2D4C9' : '#47554D',
      outline: dark ? '#899A90' : '#78867E',
      error: dark ? '#FFB4AB' : '#B3261E',
      errorContainer: dark ? '#93000A' : '#F9DEDC',
      onError: dark ? '#690005' : '#FFFFFF',
    },
  };
}

export type AppTheme = ReturnType<typeof createAppTheme>;
