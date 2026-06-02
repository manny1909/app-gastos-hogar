import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Text, useTheme } from 'react-native-paper';

export function ExpensesScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Gastos del hogar
          </Text>
          <Text
            variant="bodyLarge"
            style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            Vista inicial para organizar los gastos familiares.
          </Text>
        </View>

        <Card mode="outlined" style={styles.summaryCard}>
          <Card.Content style={styles.summaryContent}>
            <Text
              variant="labelLarge"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Total del mes
            </Text>
            <Text variant="displaySmall">$0</Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              La captura de gastos se implementara en una fase posterior.
            </Text>
          </Card.Content>
        </Card>

        <Button mode="contained" disabled>
          Agregar gasto
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    gap: 24,
    padding: 24,
  },
  header: {
    gap: 8,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    maxWidth: 360,
  },
  summaryCard: {
    borderRadius: 8,
  },
  summaryContent: {
    gap: 8,
  },
});
