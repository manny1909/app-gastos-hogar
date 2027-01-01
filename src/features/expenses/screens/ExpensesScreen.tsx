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
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import { OutlinedSelectorButton } from '@shared/components/OutlinedSelectorButton';
import {
  CategoryBreakdownCard,
  ClassificationTotalsCard,
  StateCard,
} from '@features/expenses/components';
import { useExpensesList } from '@features/expenses/hooks';
import {
  currentMonthKey,
  formatCurrency,
  formatMonthName,
  getCategoryIconName,
  getExpenseClassificationLabel,
  shiftMonthKey,
  summarizeByCategory,
  summarizeByClassification,
} from '@features/expenses/utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function ExpensesScreen({ navigation }: Props) {
  const theme = useTheme();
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
      edges={['top', 'left', 'right']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={expenses}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Icon
                source="receipt-text-outline"
                size={26}
                color={theme.colors.primary}
              />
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
                    <OutlinedSelectorButton
                      icon="calendar-month-outline"
                      label={formatMonthName(month)}
                      onPress={() => setMonthMenuVisible(true)}
                      accessibilityLabel={`Mes seleccionado: ${formatMonthName(month)}`}
                    />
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
            <Card.Actions style={styles.cardActions}>
              <Button
                testID="btn-editar"
                accessibilityLabel={`Editar gasto: ${item.description}`}
                icon="pencil-outline"
                mode="text"
                style={styles.actionButton}
                contentStyle={styles.actionContent}
                onPress={() =>
                  navigation.navigate('ExpenseForm', { expenseId: item.id })
                }
              >
                Editar
              </Button>
              <Button
                testID="btn-eliminar"
                accessibilityLabel={`Eliminar gasto: ${item.description}`}
                icon="trash-can-outline"
                mode="text"
                textColor={theme.colors.error}
                loading={deletingId === item.id}
                disabled={deletingId === item.id}
                style={styles.actionButton}
                contentStyle={styles.actionContent}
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
        accessibilityLabel="Nuevo gasto"
        icon="plus"
        size="medium"
        color={theme.colors.onPrimary}
        style={[
          styles.fab,
          { backgroundColor: theme.colors.primary },
        ]}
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
    paddingBottom: 112,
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
  total: {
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
  cardActions: {
    flexWrap: 'wrap',
    gap: 4,
    justifyContent: 'flex-start',
    paddingBottom: 4,
    paddingHorizontal: 8,
    paddingTop: 0,
  },
  actionButton: {
    flexShrink: 1,
    minHeight: 48,
  },
  actionContent: {
    minHeight: 48,
  },
  loadingState: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 160,
  },
  fab: {
    alignItems: 'center',
    borderRadius: 28,
    bottom: 16,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: 24,
    width: 56,
  },
});
