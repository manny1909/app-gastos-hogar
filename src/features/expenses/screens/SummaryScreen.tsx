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
  FamilyContributionComparisonCard,
  HouseholdRealSpendingCard,
  StateCard,
} from '@features/expenses/components';
import { useMonthDetail } from '@features/expenses/hooks';
import {
  compareFamilyContributions,
  currentMonthKey,
  formatCurrency,
  formatMonthName,
  shiftMonthKey,
  summarizeByCategory,
  summarizeByClassification,
  summarizeHouseholdRealSpending,
} from '@features/expenses/utils';
import { useIncomesList } from '@features/incomes/hooks';
import {
  calculateMonthlyFlows,
  summarizeIncomes,
} from '@features/incomes/utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Summary'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function SummaryScreen({ navigation }: Props) {
  const theme = useTheme();
  const [month, setMonth] = useState(currentMonthKey);
  const {
    error: expenseError,
    expenses,
    loading: expensesLoading,
    loadMonthExpenses,
  } = useMonthDetail(month);
  const {
    error: incomeError,
    incomes: monthlyIncomes,
    loading: incomesLoading,
    loadIncomes,
  } = useIncomesList(month);

  const loading = expensesLoading || incomesLoading;
  const loadError = expenseError ?? incomeError;

  const breakdown = summarizeByCategory(expenses);
  const classificationTotals = summarizeByClassification(expenses);
  const expenseTotal = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const incomeSummary = summarizeIncomes(monthlyIncomes);
  const flows = calculateMonthlyFlows(incomeSummary, expenseTotal);
  const householdSpending = summarizeHouseholdRealSpending(expenses);
  const familyComparison = compareFamilyContributions(
    incomeSummary.familyContribution,
    householdSpending.total,
  );
  const hasMovements = expenses.length > 0 || monthlyIncomes.length > 0;

  useFocusEffect(
    useCallback(() => {
      void loadMonthExpenses();
      void loadIncomes();
    }, [loadMonthExpenses, loadIncomes]),
  );

  const goToMonth = (offset: number) => {
    setMonth((current) => shiftMonthKey(current, offset));
  };

  const retry = () => {
    void loadMonthExpenses();
    void loadIncomes();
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

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator />
            <Text variant="bodyMedium">Cargando resumen...</Text>
          </View>
        ) : loadError ? (
          <StateCard
            variant="error"
            icon="alert-circle-outline"
            title="No se pudo cargar el resumen"
            message={loadError}
            actionIcon="refresh"
            actionLabel="Reintentar"
            onAction={retry}
          />
        ) : !hasMovements ? (
          <StateCard
            icon="chart-donut"
            title="Sin movimientos este mes"
            message="Cuando registres ingresos o gastos, aquí verás el resumen integrado."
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
                  Total de gastos del mes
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
                  {expenses.length === 1
                    ? 'gasto registrado'
                    : 'gastos registrados'}
                </Text>
              </Card.Content>
            </Card>

            <Card
              mode="outlined"
              style={[
                styles.incomeCard,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Card.Content style={styles.incomeContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Ingresos del mes
                </Text>
                <Text variant="headlineSmall">
                  {formatCurrency(incomeSummary.total)}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {incomeSummary.count}{' '}
                  {incomeSummary.count === 1
                    ? 'ingreso registrado'
                    : 'ingresos registrados'}
                </Text>
                <View style={styles.incomeBreakdown}>
                  <SummaryLine
                    label="Ingresos propios"
                    value={incomeSummary.ownIncome}
                  />
                  <SummaryLine
                    label="Aportes familiares"
                    value={incomeSummary.familyContribution}
                  />
                  {incomeSummary.additionalIncome > 0 ? (
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      Los ingresos propios incluyen{' '}
                      {formatCurrency(incomeSummary.additionalIncome)} de
                      ingresos adicionales.
                    </Text>
                  ) : null}
                </View>
              </Card.Content>
            </Card>

            <View style={styles.flowSection}>
              <Text variant="titleMedium">Flujos del mes</Text>
              <Card mode="outlined" style={styles.flowCard}>
                <Card.Content style={styles.flowContent}>
                  <Text variant="labelLarge">
                    Ingresos propios − gastos totales + ingresos adicionales
                  </Text>
                  <Text variant="headlineSmall">
                    {formatCurrency(flows.ownResult)}
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Ingresos propios base {formatCurrency(incomeSummary.ownBaseIncome)}{' '}
                    + adicionales {formatCurrency(incomeSummary.additionalIncome)}{' '}
                    − gastos {formatCurrency(expenseTotal)}.
                  </Text>
                </Card.Content>
              </Card>
              <Card mode="outlined" style={styles.flowCard}>
                <Card.Content style={styles.flowContent}>
                  <Text variant="labelLarge">
                    Resultado anterior + aportes familiares recibidos
                  </Text>
                  <Text variant="headlineSmall">
                    {formatCurrency(flows.familyResult)}
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {formatCurrency(flows.ownResult)} + aportes familiares{' '}
                    {formatCurrency(incomeSummary.familyContribution)}.
                  </Text>
                </Card.Content>
              </Card>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Son indicadores informativos del mes: no crean movimientos y no
                equivalen a dinero ahorrado o disponible.
              </Text>
            </View>

            <HouseholdRealSpendingCard summary={householdSpending} />
            <FamilyContributionComparisonCard comparison={familyComparison} />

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
            <Button
              icon="cash"
              mode="outlined"
              onPress={() => navigation.navigate('Incomes')}
            >
              Ver ingresos
            </Button>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryLine({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.summaryLine}>
      <Text variant="bodyMedium">{label}</Text>
      <Text variant="bodyMedium">{formatCurrency(value)}</Text>
    </View>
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
    justifyContent: 'center',
    minHeight: 200,
  },
  incomeCard: {
    borderRadius: 16,
  },
  incomeContent: {
    gap: 6,
  },
  incomeBreakdown: {
    gap: 6,
    marginTop: 6,
  },
  summaryLine: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flowSection: {
    gap: 12,
  },
  flowCard: {
    borderRadius: 16,
  },
  flowContent: {
    gap: 6,
  },
});
