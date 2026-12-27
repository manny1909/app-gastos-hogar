import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  FAB,
  Icon,
  Menu,
  Portal,
  Text,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import {
  CategoryBreakdownCard,
  ClassificationTotalsCard,
  StateCard,
} from '@features/expenses/components';
import { useExpensesList } from '@features/expenses/hooks';
import {
  currentMonthKey,
  formatCurrency,
  getExpenseClassificationLabel,
  formatMonthName,
  summarizeByClassification,
  shiftMonthKey,
  summarizeByCategory,
} from '@features/expenses/utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function ExpensesScreen({ navigation }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState(currentMonthKey);
  const {
    deletingId,
    deleteExpense,
    error,
    expenses,
    loadExpenses,
    loading,
    monthlyExpenses,
  } = useExpensesList(month);
  const [expenseToDelete, setExpenseToDelete] =
    useState<ExpenseWithCategory | null>(null);
  const [monthMenuVisible, setMonthMenuVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const currentMonth = currentMonthKey();

      if (currentMonth !== month) {
        setMonth(currentMonth);
        return;
      }

      void loadExpenses();
    }, [loadExpenses, month]),
  );

  const total = monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const classificationTotals = summarizeByClassification(monthlyExpenses);
  const categoryBreakdown = summarizeByCategory(monthlyExpenses);
  const showSummary = expenses.length > 0 || (!loading && !error);
  const monthOptions = Array.from({ length: 24 }, (_, index) =>
    shiftMonthKey(currentMonthKey(), -index),
  );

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
            <View style={styles.titleRow}>
              <Icon source="home" size={26} color={theme.colors.primary} />
              <Text testID="lbl-titulo" variant="titleLarge" style={styles.title}>
                Gastos Hogar
              </Text>
            </View>

            {showSummary ? (
              <>
                <Menu
                  visible={monthMenuVisible}
                  onDismiss={() => setMonthMenuVisible(false)}
                  anchor={
                    <Button
                      mode="outlined"
                      icon="calendar-month-outline"
                      onPress={() => setMonthMenuVisible(true)}
                      accessibilityLabel={`Mes seleccionado: ${formatMonthName(month)}`}
                    >
                      {formatMonthName(month)}
                    </Button>
                  }
                >
                  {monthOptions.map((option) => (
                    <Menu.Item
                      key={option}
                      leadingIcon={option === month ? 'check' : undefined}
                      title={formatMonthName(option)}
                      onPress={() => {
                        setMonth(option);
                        setMonthMenuVisible(false);
                      }}
                    />
                  ))}
                </Menu>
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
                      style={[styles.total, { color: theme.colors.onPrimary }]}
                    >
                      {formatCurrency(total)}
                    </Text>
                    <Text
                      variant="bodyMedium"
                      style={{ color: theme.colors.onPrimary }}
                    >
                      {monthlyExpenses.length}{' '}
                      {monthlyExpenses.length === 1 ? 'gasto' : 'gastos'} del mes
                    </Text>
                  </Card.Content>
                </Card>
                <ClassificationTotalsCard totals={classificationTotals} />
                <CategoryBreakdownCard
                  breakdown={categoryBreakdown}
                  showDistributionBar={false}
                />
              </>
            ) : null}

            {error ? (
              <StateCard
                variant="error"
                icon="alert-circle-outline"
                title="No se pudieron cargar los gastos"
                message={error}
                actionIcon="refresh"
                actionLabel="Reintentar"
                onAction={() => void loadExpenses()}
              />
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
            <Card.Actions>
              <Button
                testID="btn-editar"
                icon="pencil-outline"
                mode="outlined"
                onPress={() =>
                  navigation.navigate('ExpenseForm', { expenseId: item.id })
                }
              >
                Editar
              </Button>
              <Button
                testID="btn-eliminar"
                icon="trash-can-outline"
                mode="outlined"
                textColor={theme.colors.error}
                loading={deletingId === item.id}
                disabled={deletingId === item.id}
                onPress={() => setExpenseToDelete(item)}
              >
                Eliminar
              </Button>
            </Card.Actions>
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
              icon="receipt-text-outline"
              title="No hay gastos registrados"
              message="Crea el primer gasto para empezar a registrar movimientos."
            />
          )
        }
      />

      <FAB
        testID="fab-nuevo-gasto"
        icon="plus"
        label="Nuevo gasto"
        style={[styles.fab, { bottom: 80 + insets.bottom }]}
        onPress={() => navigation.navigate('ExpenseForm')}
      />

      <Portal>
        <Dialog
          visible={expenseToDelete !== null}
          onDismiss={() => setExpenseToDelete(null)}
        >
          <Dialog.Title>Eliminar gasto</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {expenseToDelete
                ? `¿Eliminar "${expenseToDelete.description}"?`
                : '¿Eliminar este gasto?'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              onPress={() => setExpenseToDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              onPress={async () => {
                if (!expenseToDelete) {
                  return;
                }

                const targetId = expenseToDelete.id;
                setExpenseToDelete(null);
                await deleteExpense(targetId);
              }}
            >
              Eliminar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 104,
    gap: 14,
  },
  header: {
    gap: 12,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  title: {
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 16,
  },
  summaryContent: {
    gap: 6,
  },
  total: {
    fontWeight: '700',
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
  fab: {
    position: 'absolute',
    right: 24,
  },
});
