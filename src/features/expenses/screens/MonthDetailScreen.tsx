import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { useMonthDetail } from '@features/expenses/hooks';
import {
  formatCurrency,
  formatMonthName,
  formatPercentage,
  summarizeByCategory,
} from '@features/expenses/utils';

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
  const showSummary = expenses.length > 0 || (!loading && !error);
  const breakdown = summarizeByCategory(expenses);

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

            {showSummary ? (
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
                    {expenses.length}{' '}
                    {expenses.length === 1 ? 'gasto' : 'gastos'}
                  </Text>
                </Card.Content>
              </Card>
            ) : null}

            {error ? (
              <Card mode="outlined" style={styles.errorCard}>
                <Card.Content style={styles.errorContent}>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.error }}
                  >
                    {error}
                  </Text>
                  <Button
                    icon="refresh"
                    mode="outlined"
                    onPress={() => void loadMonthExpenses()}
                  >
                    Reintentar
                  </Button>
                </Card.Content>
              </Card>
            ) : null}

            {breakdown.length > 0 ? (
              <Card mode="outlined" style={styles.breakdownCard}>
                <Card.Content style={styles.breakdownContent}>
                  <Text variant="titleMedium">Por categoría</Text>
                  {breakdown.map((item) => (
                    <View key={item.name} style={styles.breakdownRow}>
                      <View style={styles.breakdownText}>
                        <Text variant="bodyMedium">{item.name}</Text>
                        <Text
                          variant="bodySmall"
                          style={{ color: theme.colors.onSurfaceVariant }}
                        >
                          {formatPercentage(item.percentage)}
                        </Text>
                      </View>
                      <Text variant="bodyMedium">
                        {formatCurrency(item.total)}
                      </Text>
                    </View>
                  ))}
                </Card.Content>
              </Card>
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
                    {item.date} - {item.categoryName ?? 'Sin categoría'}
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
          ) : error ? null : (
            <Card mode="outlined" style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <Text variant="titleMedium">
                  No hay gastos en {monthName}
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
  errorCard: {
    borderRadius: 8,
  },
  errorContent: {
    gap: 12,
  },
  breakdownCard: {
    borderRadius: 8,
  },
  breakdownContent: {
    gap: 10,
  },
  breakdownRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  breakdownText: {
    flex: 1,
    gap: 2,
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
