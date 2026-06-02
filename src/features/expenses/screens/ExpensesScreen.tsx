import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';

type Props = NativeStackScreenProps<RootStackParamList, 'Expenses'>;

export function ExpensesScreen({ navigation }: Props) {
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

        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('ExpenseForm')}
          >
            Agregar gasto
          </Button>
          <Button mode="outlined" onPress={() => navigation.navigate('History')}>
            Ver historico
          </Button>
          <Button mode="outlined" onPress={() => navigation.navigate('Export')}>
            Exportar
          </Button>
        </View>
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
  actions: {
    gap: 12,
  },
});
