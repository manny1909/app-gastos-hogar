import type { PropsWithChildren } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DatabaseProvider } from './DatabaseProvider';
import { appTheme } from '@app/theme';

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={appTheme}>
        <DatabaseProvider>{children}</DatabaseProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
