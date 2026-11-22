import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Button,
  Card,
  Dialog,
  FAB,
  Portal,
  Text,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import { useExpensesList } from '@features/expenses/hooks';

type Props = NativeStackScreenProps<RootStackParamList, 'Expenses'>;

export function ExpensesScreen({ navigation }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { deletingId, deleteExpense, error, expenses, loadExpenses, loading } =
    useExpensesList();
  const [expenseToDelete, setExpenseToDelete] =
    useState<ExpenseWithCategory | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadExpenses();
    }, [loadExpenses]),
  );

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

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
              <View style={styles.titleContent}>
                <Text variant="headlineMedium" style={styles.title}>
                  Gastos del hogar
                </Text>
              </View>
              <Button
                icon="history"
                mode="outlined"
                onPress={() => navigation.navigate('History')}
              >
                Histórico
              </Button>
            </View>
            <Text
              variant="bodyLarge"
              style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
            >
              Lista funcional de gastos con creacion, edicion y eliminacion.
            </Text>

            <Card mode="outlined" style={styles.summaryCard}>
              <Card.Content style={styles.summaryContent}>
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Total listado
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
                    {item.date} - {item.categoryName ?? 'Sin categoria'}
                  </Text>
                </View>
                <Text variant="titleMedium">{formatCurrency(item.amount)}</Text>
              </View>
            </Card.Content>
            <Card.Actions>
              <Button
                icon="pencil-outline"
                mode="text"
                onPress={() =>
                  navigation.navigate('ExpenseForm', { expenseId: item.id })
                }
              >
                Editar
              </Button>
              <Button
                icon="trash-can-outline"
                mode="text"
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
              <Text variant="bodyMedium">Cargando gastos...</Text>
            </View>
          ) : (
            <Card mode="outlined" style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <Text variant="titleMedium">No hay gastos registrados</Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Crea el primer gasto para empezar a registrar movimientos.
                </Text>
              </Card.Content>
            </Card>
          )
        }
      />

      <FAB
        icon="plus"
        label="Nuevo gasto"
        style={[styles.fab, { bottom: 24 + insets.bottom }]}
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
                ? `Eliminar "${expenseToDelete.description}"?`
                : 'Eliminar este gasto?'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setExpenseToDelete(null)}>Cancelar</Button>
            <Button
              textColor={theme.colors.error}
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

function formatCurrency(value: number) {
  return new Intl.NumberFormat('es-CO', {
    currency: 'COP',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    padding: 24,
    paddingBottom: 120,
    gap: 16,
  },
  header: {
    gap: 12,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  titleContent: {
    flex: 1,
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    maxWidth: 420,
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
  fab: {
    position: 'absolute',
    right: 24,
  },
});
