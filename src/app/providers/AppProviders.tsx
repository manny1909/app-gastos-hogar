import type { PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { DatabaseProvider } from './DatabaseProvider';
import {
  ThemePreferenceProvider,
  useThemePreference,
} from './ThemePreferenceProvider';
import { createAppTheme } from '@app/theme';
import { isDarkTheme } from '@app/theme/preference';

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <ThemePreferenceProvider>
        <ThemedApp>{children}</ThemedApp>
      </ThemePreferenceProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const { preference } = useThemePreference();
  const dark = isDarkTheme(preference, systemScheme);
  const appTheme = createAppTheme(dark);

  return (
    <PaperProvider theme={appTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <DatabaseProvider>{children}</DatabaseProvider>
    </PaperProvider>
  );
}
