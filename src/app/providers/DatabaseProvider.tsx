import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';

import { runMigrations } from '@database/migrations';

type DatabaseStatus = 'loading' | 'ready' | 'error';

export function DatabaseProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<DatabaseStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const theme = useTheme();

  useEffect(() => {
    let isMounted = true;

    async function initializeDatabase() {
      try {
        await runMigrations();

        if (isMounted) {
          setStatus('ready');
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Error desconocido',
          );
          setStatus('error');
        }
      }
    }

    void initializeDatabase();

    return () => {
      isMounted = false;
    };
  }, []);

  if (status === 'loading') {
    return (
      <View
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <ActivityIndicator />
        <Text variant="bodyMedium">Inicializando base de datos...</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <Text variant="titleMedium">No se pudo inicializar la base de datos</Text>
        <Text
          variant="bodyMedium"
          style={[styles.errorText, { color: theme.colors.error }]}
        >
          {errorMessage}
        </Text>
      </View>
    );
  }

  return children;
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    textAlign: 'center',
  },
});
