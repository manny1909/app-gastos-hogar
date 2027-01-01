import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ActivityIndicator, Card, Icon, Text, useTheme } from 'react-native-paper';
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
  getCategoryIconName,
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
              <Card
                mode="contained"
                style={[
                  styles.summaryCard,
                  { backgroundColor: theme.colors.primary },
                ]}
              >
                <Card.Content style={styles.summaryContent}>
                  <Text
                    variant="labelLarge"
                    style={{ color: theme.colors.onPrimary }}
                  >
                    Total del mes
                  </Text>
                  <Text
                    variant="headlineSmall"
                    style={[styles.summaryTotal, { color: theme.colors.onPrimary }]}
                  >
                    {formatCurrency(total)}
                  </Text>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onPrimary }}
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
          <Card
            mode="outlined"
            style={[
              styles.expenseCard,
              { borderColor: theme.colors.outlineVariant },
            ]}
          >
            <Card.Content style={styles.expenseContent}>
              <View style={styles.expenseHeader}>
                <View
                  style={[
                    styles.expenseIcon,
                    { backgroundColor: theme.colors.primaryContainer },
                  ]}
                >
                  <Icon
                    source={getCategoryIconName(
                      item.categoryName,
                      'receipt-text-outline',
                    )}
                    size={22}
                    color={theme.colors.primary}
                  />
                </View>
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
                <Text variant="titleSmall" style={styles.amount}>
                  {formatCurrency(item.amount)}
                </Text>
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
    flexShrink: 1,
    fontWeight: '700',
    minWidth: 0,
  },
  summaryCard: {
    borderRadius: 16,
  },
  summaryContent: {
    gap: 6,
  },
  summaryTotal: {
    fontWeight: '700',
  },
  expenseCard: {
    borderRadius: 16,
  },
  expenseContent: {
    paddingBottom: 4,
  },
  expenseHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  expenseIcon: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  expenseText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  amount: {
    flexShrink: 1,
    fontWeight: '700',
    maxWidth: '100%',
    textAlign: 'right',
  },
  loadingState: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 160,
  },
});
