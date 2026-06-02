import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Card, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { useMonthDetail } from '@features/expenses/hooks';

type Props = NativeStackScreenProps<RootStackParamList, 'MonthDetail'>;

export function MonthDetailScreen({ route }: Props) {
  const theme = useTheme();
  const { month } = route.params;
  const { error, expenses, loading, loadMonthExpenses } =
    useMonthDetail(month);

  useFocusEffect(
    useCallback(() => {
      void loadMonthExpenses();
    }, [loadMonthExpenses]),
  );

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const monthName = formatMonthName(month);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={expenses}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="headlineMedium" style={styles.title}>
              {monthName}
            </Text>

            <Card mode="outlined" style={styles.summaryCard}>
              <Card.Content style={styles.summaryContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Total del mes
                </Text>
                <Text variant="headlineSmall">{formatCurrency(total)}</Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {expenses.length} {expenses.length === 1 ? 'gasto' : 'gastos'}
                </Text>
              </Card.Content>
            </Card>

            {error ? (
              <Text variant="bodyMedium" style={{ color: theme.colors.error }}>
                {error}
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <Card mode="outlined" style={styles.expenseCard}>
            <Card.Content style={styles.expenseContent}>
              <View style={styles.expenseHeader}>
                <View style={styles.expenseText}>
                  <Text variant="titleMedium">{item.description}</Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.date}
                  </Text>
                </View>
                <Text variant="titleMedium">{formatCurrency(item.amount)}</Text>
              </View>
            </Card.Content>
          </Card>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingState}>
              <Text variant="bodyMedium">Cargando gastos...</Text>
            </View>
          ) : (
            <Card mode="outlined" style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <Text variant="titleMedium">
                  No hay gastos en este mes
                </Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Este mes no tiene registros de gastos.
                </Text>
              </Card.Content>
            </Card>
          )
        }
      />
    </SafeAreaView>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-CO', {
    currency: 'COP',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value);
}

function formatMonthName(month: string): string {
  const [year, monthNum] = month.split('-');
  const months = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  const monthIndex = parseInt(monthNum, 10) - 1;
  return `${months[monthIndex]} ${year}`;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    padding: 24,
    paddingBottom: 24,
    gap: 16,
  },
  header: {
    gap: 12,
  },
  title: {
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 8,
  },
  summaryContent: {
    gap: 6,
  },
  expenseCard: {
    borderRadius: 8,
  },
  expenseContent: {
    paddingBottom: 8,
  },
  expenseHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  expenseText: {
    flex: 1,
    gap: 2,
  },
  emptyCard: {
    borderRadius: 8,
  },
  emptyContent: {
    gap: 8,
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
});
