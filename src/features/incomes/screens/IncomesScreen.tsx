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
import type { Income } from '@features/incomes/types';
import { useIncomesList } from '@features/incomes/hooks';
import { StateCard } from '@features/expenses/components';
import {
  currentMonthKey,
  formatCurrency,
  formatMonthName,
  shiftMonthKey,
} from '@features/expenses/utils';
import {
  getIncomeCategoryLabel,
  getIncomeOriginLabel,
  summarizeIncomes,
} from '@features/incomes/utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Incomes'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function IncomesScreen({ navigation }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [month, setMonth] = useState(currentMonthKey);
  const {
    deletingId,
    deleteIncome,
    error,
    incomes,
    loadIncomes,
    loading,
  } = useIncomesList(month);
  const [incomeToDelete, setIncomeToDelete] = useState<Income | null>(null);
  const [monthMenuVisible, setMonthMenuVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void loadIncomes();
    }, [loadIncomes]),
  );

  const summary = summarizeIncomes(incomes);
  const monthOptions = Array.from({ length: 24 }, (_, index) =>
    shiftMonthKey(currentMonthKey(), -index),
  );

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={incomes}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Icon source="cash" size={26} color={theme.colors.primary} />
              <Text testID="lbl-titulo" variant="titleLarge" style={styles.title}>
                Ingresos
              </Text>
            </View>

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
                  {formatCurrency(summary.total)}
                </Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onPrimary }}
                >
                  {summary.count}{' '}
                  {summary.count === 1 ? 'ingreso' : 'ingresos'} del mes
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onPrimary }}
                >
                  Propios: {formatCurrency(summary.ownIncome)} · Aportes
                  familiares: {formatCurrency(summary.familyContribution)}
                </Text>
              </Card.Content>
            </Card>

            {error ? (
              <StateCard
                variant="error"
                icon="alert-circle-outline"
                title="No se pudieron cargar los ingresos"
                message={error}
                actionIcon="refresh"
                actionLabel="Reintentar"
                onAction={() => void loadIncomes()}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <Card mode="outlined" style={styles.incomeCard}>
            <Card.Content style={styles.incomeContent}>
              <View style={styles.incomeHeader}>
                <View style={styles.incomeText}>
                  <Text variant="titleMedium">{item.description}</Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.date} · {getIncomeOriginLabel(item.origin)} ·{' '}
                    {getIncomeCategoryLabel(item.category, item.categoryName)}
                  </Text>
                  {item.observation ? (
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      Observación: {item.observation}
                    </Text>
                  ) : null}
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
                  navigation.navigate('IncomeForm', { incomeId: item.id })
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
                onPress={() => setIncomeToDelete(item)}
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
              <Text variant="bodyMedium">Cargando ingresos...</Text>
            </View>
          ) : error ? null : (
            <StateCard
              icon="cash"
              title="No hay ingresos registrados"
              message="Registra el primer ingreso para empezar a controlar tus entradas de dinero."
            />
          )
        }
      />

      <FAB
        testID="fab-nuevo-ingreso"
        icon="plus"
        label="Nuevo ingreso"
        style={[styles.fab, { bottom: 80 + insets.bottom }]}
        onPress={() => navigation.navigate('IncomeForm')}
      />

      <Portal>
        <Dialog
          visible={incomeToDelete !== null}
          onDismiss={() => setIncomeToDelete(null)}
        >
          <Dialog.Title>Eliminar ingreso</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Este ingreso será eliminado de forma permanente.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              onPress={() => setIncomeToDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              loading={deletingId === incomeToDelete?.id}
              disabled={deletingId === incomeToDelete?.id}
              onPress={async () => {
                if (!incomeToDelete) {
                  return;
                }

                const targetId = incomeToDelete.id;
                setIncomeToDelete(null);
                await deleteIncome(targetId);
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
  incomeCard: {
    borderRadius: 8,
  },
  incomeContent: {
    paddingBottom: 8,
  },
  incomeHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  incomeText: {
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
