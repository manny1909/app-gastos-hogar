import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  IconButton,
  Text,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import {
  CategoryBreakdownCard,
  ClassificationTotalsCard,
  StateCard,
} from '@features/expenses/components';
import { useMonthDetail } from '@features/expenses/hooks';
import {
  currentMonthKey,
  formatCurrency,
  formatMonthName,
  shiftMonthKey,
  summarizeByCategory,
  summarizeByClassification,
} from '@features/expenses/utils';
import { useIncomesList } from '@features/incomes/hooks';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Summary'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function SummaryScreen({ navigation }: Props) {
  const theme = useTheme();
  const [month, setMonth] = useState(currentMonthKey);
  const { error, expenses, loading, loadMonthExpenses } = useMonthDetail(month);
  const { incomes: monthlyIncomes, loadIncomes, error: incomeError } =
    useIncomesList(month);
  const breakdown = summarizeByCategory(expenses);
  const classificationTotals = summarizeByClassification(expenses);
  const expenseTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const incomeTotal = monthlyIncomes.reduce((sum, income) => sum + income.amount, 0);
  const ownIncome = monthlyIncomes
    .filter((income) => income.origin === 'own')
    .reduce((sum, income) => sum + income.amount, 0);
  const familyContribution = monthlyIncomes
    .filter((income) => income.origin === 'family')
    .reduce((sum, income) => sum + income.amount, 0);

  useFocusEffect(
    useCallback(() => {
      void loadMonthExpenses();
      void loadIncomes();
    }, [loadMonthExpenses, loadIncomes]),
  );

  const goToMonth = (offset: number) => {
    setMonth((current) => shiftMonthKey(current, offset));
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text variant="headlineMedium" style={styles.title}>
            Resumen
          </Text>
          <View style={styles.monthSelector}>
            <IconButton
              accessibilityLabel="Mes anterior"
              icon="chevron-left"
              onPress={() => goToMonth(-1)}
            />
            <Text variant="titleMedium" style={styles.monthName}>
              {formatMonthName(month)}
            </Text>
            <IconButton
              accessibilityLabel="Mes siguiente"
              disabled={month >= currentMonthKey()}
              icon="chevron-right"
              onPress={() => goToMonth(1)}
            />
          </View>
        </View>

        {loading || incomeError ? (
          <View style={styles.loading}>
            <ActivityIndicator />
            <Text variant="bodyMedium">Cargando resumen...</Text>
          </View>
        ) : error ? (
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo cargar el resumen"
            message={error}
            actionIcon="refresh"
            actionLabel="Reintentar"
            onAction={() => void loadMonthExpenses()}
          />
        ) : (
          <>
            <Card
              mode="contained"
              style={[
                styles.totalCard,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Card.Content style={styles.totalContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onPrimary }}
                >
                  Total del mes
                </Text>
                <Text
                  variant="headlineMedium"
                  style={[styles.total, { color: theme.colors.onPrimary }]}
                >
                  {formatCurrency(expenseTotal)}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onPrimary }}
                >
                  {expenses.length}{' '}
                  {expenses.length === 1 ? 'gasto registrado' : 'gastos registrados'}
                </Text>
              </Card.Content>
            </Card>

            <Card
              mode="outlined"
              style={[styles.incomeCard, { backgroundColor: theme.colors.primaryContainer }]}
            >
              <Card.Content style={styles.incomeContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Ingresos del mes
                </Text>
                <Text variant="headlineSmall">
                  {formatCurrency(incomeTotal)}
                </Text>
                <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {monthlyIncomes.length}{' '}
                  {monthlyIncomes.length === 1 ? 'ingreso registrado' : 'ingresos registrados'}
                </Text>
              </Card.Content>
            </Card>

            <View style={styles.flowRow}>
              <Card mode="outlined" style={styles.flowCard}>
                <Card.Content style={styles.flowContent}>
                  <Text variant="labelLarge">Ingresos propios − Gastos</Text>
                  <Text variant="headlineMedium">
                    {formatCurrency(ownIncome - expenseTotal)}
                  </Text>
                </Card.Content>
              </Card>
              <Card mode="outlined" style={styles.flowCard}>
                <Card.Content style={styles.flowContent}>
                  <Text variant="labelLarge">Resultado + Aportes familiares</Text>
                  <Text variant="headlineMedium">
                    {formatCurrency(ownIncome - expenseTotal + familyContribution)}
                  </Text>
                </Card.Content>
              </Card>
            </View>

            <ClassificationTotalsCard totals={classificationTotals} />

            {breakdown.length ? (
              <CategoryBreakdownCard breakdown={breakdown} />
            ) : (
              <StateCard
                icon="chart-donut"
                title="Aún no hay gastos este mes"
                message="Cuando registres un gasto, aquí verás cómo se distribuye por categoría."
              />
            )}

            <Button
              icon="format-list-bulleted"
              mode="outlined"
              onPress={() => navigation.navigate('MonthDetail', { month })}
            >
              Ver gastos del mes
            </Button>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 20,
    padding: 24,
    paddingBottom: 36,
  },
  heading: {
    gap: 12,
  },
  title: {
    fontWeight: '700',
  },
  monthSelector: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  monthName: {
    minWidth: 160,
    textAlign: 'center',
  },
  totalCard: {
    borderRadius: 16,
  },
  totalContent: {
    gap: 6,
  },
  total: {
    fontWeight: '700',
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    minHeight: 200,
    justifyContent: 'center',
  },
  incomeCard: {
    borderRadius: 16,
  },
  incomeContent: {
    gap: 6,
  },
  flowRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  flowCard: {
    flex: 1,
    borderRadius: 16,
  },
  flowContent: {
    gap: 6,
  },
});
