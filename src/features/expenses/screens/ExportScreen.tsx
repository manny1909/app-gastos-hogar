import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  Icon,
  Snackbar,
  Text,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StateCard } from '@features/expenses/components';
import { useExpenseExport } from '@features/expenses/hooks';

export function ExportScreen() {
  const theme = useTheme();
  const { error, exportExpenses, exporting, message } = useExpenseExport();
  const [snackbarVisible, setSnackbarVisible] = useState(false);

  const handleExport = async () => {
    const result = await exportExpenses();
    setSnackbarVisible(result);
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Exportar ingresos y gastos
        </Text>
        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
        >
          <Card.Content style={styles.cardContent}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="file-excel-outline"
                size={42}
                color={theme.colors.primary}
              />
            </View>
            <Text variant="titleLarge" style={styles.centered}>
              Una copia para tus hojas de cálculo
            </Text>
            <Text
              variant="bodyMedium"
              style={[styles.centered, { color: theme.colors.onSurfaceVariant }]}
            >
              Se exportarán todos tus ingresos y gastos a un archivo CSV que
              puedes abrir con Excel u otra aplicación de hojas de cálculo.
            </Text>
            <Text
              variant="bodySmall"
              style={[styles.centered, { color: theme.colors.onSurfaceVariant }]}
            >
              El archivo se genera en el dispositivo. No se envían tus datos a
              ningún servicio.
            </Text>
            <Button
              icon="share-variant"
              mode="contained"
              loading={exporting}
              disabled={exporting}
              onPress={() => void handleExport()}
              style={styles.button}
              contentStyle={styles.buttonContent}
            >
              {exporting ? 'Preparando archivo...' : 'Exportar CSV'}
            </Button>
          </Card.Content>
        </Card>

        {error ? (
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo exportar"
            message={error}
            actionIcon="refresh"
            actionLabel="Intentar de nuevo"
            onAction={() => void handleExport()}
          />
        ) : null}

        {exporting ? (
          <View style={styles.progress}>
            <ActivityIndicator />
            <Text variant="bodySmall">Preparando tus gastos...</Text>
          </View>
        ) : null}
      </ScrollView>
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3500}
      >
        {message}
      </Snackbar>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 18,
    padding: 24,
  },
  title: {
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
  },
  cardContent: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 20,
  },
  iconBadge: {
    alignItems: 'center',
    borderRadius: 34,
    height: 68,
    justifyContent: 'center',
    width: 68,
  },
  centered: {
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
    maxWidth: '100%',
    width: '100%',
  },
  buttonContent: {
    minHeight: 48,
  },
  progress: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
});
