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
import { useLoansSummary } from '@features/loans/hooks';
import { useSavings } from '@features/savings/hooks';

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
  const {
    balance: savingsBalance,
    error: savingsError,
    loading: savingsLoading,
    movements: savingsMovements,
    refresh: refreshSavings,
  } = useSavings();
  const {
    error: loansError,
    loading: loansLoading,
    operations,
    outstanding,
    refresh: refreshLoans,
  } = useLoansSummary(month);

  const loading =
    expensesLoading || incomesLoading || savingsLoading || loansLoading;
  const loadError =
    expenseError ?? incomeError ?? savingsError ?? loansError;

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
  const hasSpecialSummary =
    savingsMovements.length > 0 ||
    savingsBalance !== 0 ||
    outstanding.owedToUser > 0 ||
    outstanding.owedByUser > 0 ||
    operations.lent > 0 ||
    operations.borrowed > 0 ||
    operations.recovered > 0 ||
    operations.repaid > 0;
  const hasMovements =
    expenses.length > 0 || monthlyIncomes.length > 0 || hasSpecialSummary;

  useFocusEffect(
    useCallback(() => {
      void loadMonthExpenses();
      void loadIncomes();
      void refreshSavings();
      void refreshLoans();
    }, [
      loadMonthExpenses,
      loadIncomes,
      refreshSavings,
      refreshLoans,
    ]),
  );

  const goToMonth = (offset: number) => {
    setMonth((current) => shiftMonthKey(current, offset));
  };

  const retry = () => {
    void loadMonthExpenses();
    void loadIncomes();
    void refreshSavings();
    void refreshLoans();
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.heading}>
          <Text
            accessibilityRole="header"
            variant="headlineMedium"
            style={styles.title}
          >
            Resumen
          </Text>
          <View
            style={[
              styles.monthSelector,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.outlineVariant,
              },
            ]}
          >
            <IconButton
              accessibilityLabel="Mes anterior"
              accessibilityHint="Muestra el resumen del mes anterior"
              icon="chevron-left"
              size={48}
              onPress={() => goToMonth(-1)}
            />
            <Text
              accessibilityLabel={`Mes seleccionado: ${formatMonthName(month)}`}
              variant="titleMedium"
              style={styles.monthName}
            >
              {formatMonthName(month)}
            </Text>
            <IconButton
              accessibilityLabel="Mes siguiente"
              accessibilityHint="Muestra el resumen del mes siguiente"
              disabled={month >= currentMonthKey()}
              icon="chevron-right"
              size={48}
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
                  accessibilityLabel={`Total de gastos del mes: ${formatCurrency(expenseTotal)}. ${expenses.length} ${expenses.length === 1 ? 'gasto registrado' : 'gastos registrados'}.`}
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
                {
                  backgroundColor: theme.colors.primaryContainer,
                  borderColor: theme.colors.outlineVariant,
                },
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
                    label="Ingresos propios (incluye adicionales)"
                    value={incomeSummary.ownIncome}
                  />
                  <SummaryLine
                    label="Aportes familiares"
                    value={incomeSummary.familyContribution}
                  />
                  {incomeSummary.additionalIncome > 0 ? (
                    <Text
                      variant="bodyMedium"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      De ese total, {formatCurrency(incomeSummary.additionalIncome)}{' '}
                      corresponden a ingresos adicionales.
                    </Text>
                  ) : null}
                </View>
              </Card.Content>
            </Card>

            <View style={styles.flowSection}>
              <Text variant="titleMedium">Flujos informativos del mes</Text>
              <FlowCard
                title="Flujo 1 · Ingresos propios − gastos"
                value={flows.ownResult}
                formula={`Base ${formatCurrency(incomeSummary.ownBaseIncome)} − gastos ${formatCurrency(expenseTotal)} + adicionales ${formatCurrency(incomeSummary.additionalIncome)}`}
                negativeMessage="Los gastos superan los ingresos propios de este flujo."
              />
              <FlowCard
                title="Flujo 2 · Flujo 1 + aportes familiares"
                value={flows.familyResult}
                formula={`${formatCurrency(flows.ownResult)} + aportes familiares ${formatCurrency(incomeSummary.familyContribution)}`}
                negativeMessage="Este flujo queda por debajo de $0, incluso al sumar los aportes familiares del mes."
              />
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Son indicadores informativos del mes: no crean movimientos y no
                equivalen a dinero ahorrado o disponible.
              </Text>
            </View>

            <Card
              mode="outlined"
              style={[
                styles.specialCard,
                { borderColor: theme.colors.outlineVariant },
              ]}
            >
              <Card.Content style={styles.specialContent}>
                <Text variant="titleMedium">Saldos acumulados</Text>
                <SummaryLine label="Ahorro" value={savingsBalance} />
                <SummaryLine label="Me deben" value={outstanding.owedToUser} />
                <SummaryLine label="Debo" value={outstanding.owedByUser} />
                <Button
                  icon="piggy-bank-outline"
                  mode="outlined"
                  contentStyle={styles.actionTarget}
                  accessibilityHint="Abre el módulo de ahorro"
                  onPress={() =>
                    navigation.navigate('Savings', {
                      month,
                      familyResult: flows.familyResult,
                    })
                  }
                >
                  Ver ahorro
                </Button>
              </Card.Content>
            </Card>

            <Card
              mode="outlined"
              style={[
                styles.specialCard,
                { borderColor: theme.colors.outlineVariant },
              ]}
            >
              <Card.Content style={styles.specialContent}>
                <Text variant="titleMedium">
                  Operaciones especiales del mes
                </Text>
                <CountLine
                  label="Préstamos realizados"
                  value={operations.lent}
                />
                <CountLine
                  label="Préstamos recibidos"
                  value={operations.borrowed}
                />
                <CountLine
                  label="Recuperaciones"
                  value={operations.recovered}
                />
                <CountLine
                  label="Devoluciones"
                  value={operations.repaid}
                />
                <Button
                  icon="hand-coin-outline"
                  mode="outlined"
                  contentStyle={styles.actionTarget}
                  accessibilityHint="Abre la lista de préstamos"
                  onPress={() => navigation.navigate('Loans')}
                >
                  Ver préstamos
                </Button>
              </Card.Content>
            </Card>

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
              contentStyle={styles.actionTarget}
              accessibilityHint="Abre el detalle de los gastos del mes seleccionado"
              onPress={() => navigation.navigate('MonthDetail', { month })}
            >
              Ver gastos del mes
            </Button>
            <Button
              icon="cash"
              mode="outlined"
              contentStyle={styles.actionTarget}
              accessibilityHint="Abre la lista de ingresos"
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
      <Text variant="bodyMedium" style={styles.summaryLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.summaryValue}>
        {formatCurrency(value)}
      </Text>
    </View>
  );
}

function CountLine({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.summaryLine}>
      <Text variant="bodyMedium" style={styles.summaryLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.summaryValue}>
        {value}
      </Text>
    </View>
  );
}

function FlowCard({
  title,
  value,
  formula,
  negativeMessage,
}: {
  title: string;
  value: number;
  formula: string;
  negativeMessage: string;
}) {
  const theme = useTheme();

  return (
    <Card
      mode="outlined"
      style={[styles.flowCard, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.flowContent}>
        <Text variant="titleSmall">{title}</Text>
        <Text
          variant="headlineSmall"
          style={{
            color: value < 0 ? theme.colors.error : theme.colors.onSurface,
            fontWeight: '700',
          }}
        >
          {formatCurrency(value)}
        </Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {formula}
        </Text>
        {value < 0 ? (
          <Text variant="bodySmall" style={{ color: theme.colors.error }}>
            {negativeMessage}
          </Text>
        ) : null}
      </Card.Content>
    </Card>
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
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 56,
    paddingHorizontal: 4,
  },
  monthName: {
    flex: 1,
    flexShrink: 1,
    fontWeight: '700',
    minWidth: 0,
    textAlign: 'center',
  },
  actionTarget: {
    minHeight: 48,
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
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    justifyContent: 'space-between',
  },
  summaryLabel: {
    flexShrink: 1,
    minWidth: 0,
  },
  summaryValue: {
    flexShrink: 1,
    maxWidth: '100%',
    textAlign: 'right',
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
  specialCard: {
    borderRadius: 16,
  },
  specialContent: {
    gap: 8,
  },
});
