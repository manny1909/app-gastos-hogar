import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, Card, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import {
  CategoryBreakdownCard,
  ClassificationTotalsCard,
  StateCard,
} from '@features/expenses/components';
import { useMonthDetail } from '@features/expenses/hooks';
import {
  formatCurrency,
  formatMonthName,
  getExpenseClassificationLabel,
  summarizeByCategory,
  summarizeByClassification,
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
  const classificationTotals = summarizeByClassification(expenses);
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
              <StateCard
                variant="error"
                icon="alert-circle-outline"
                title="No se pudieron cargar los gastos del mes"
                message={error}
                actionIcon="refresh"
                actionLabel="Reintentar"
                onAction={() => void loadMonthExpenses()}
              />
            ) : null}

            <ClassificationTotalsCard totals={classificationTotals} />
            <CategoryBreakdownCard breakdown={breakdown} />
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
                    {item.date} · Categoría: {item.categoryName ?? 'Sin categoría'}
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Clasificación: {getExpenseClassificationLabel(item.classification)}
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
              <ActivityIndicator />
              <Text variant="bodyMedium">Cargando gastos...</Text>
            </View>
          ) : error ? null : (
            <StateCard
              icon="calendar-remove-outline"
              title={`No hay gastos en ${monthName}`}
              message="Este mes no tiene registros de gastos."
            />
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
  loadingState: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 160,
  },
});
