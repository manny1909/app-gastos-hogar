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
import { OutlinedSelectorButton } from '@shared/components/OutlinedSelectorButton';
import type { Income } from '@features/incomes/types';
import { useIncomesList } from '@features/incomes/hooks';
import { StateCard } from '@features/expenses/components';
import {
  currentMonthKey,
  formatCurrency,
  formatMonthName,
  getCategoryIconName,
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
      edges={['top', 'left', 'right']}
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
          <Card
            mode="outlined"
            style={[
              styles.incomeCard,
              { borderColor: theme.colors.outlineVariant },
            ]}
          >
            <Card.Content style={styles.incomeContent}>
              <View style={styles.incomeHeader}>
                <View
                  style={[
                    styles.incomeIcon,
                    { backgroundColor: theme.colors.primaryContainer },
                  ]}
                >
                  <Icon
                    source={getCategoryIconName(item.categoryName, 'cash')}
                    size={22}
                    color={theme.colors.primary}
                  />
                </View>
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
                <Text variant="titleSmall" style={styles.amount}>
                  {formatCurrency(item.amount)}
                </Text>
              </View>
            </Card.Content>
            <Card.Actions style={styles.cardActions}>
              <Button
                testID="btn-editar"
                accessibilityLabel={`Editar ingreso: ${item.description}`}
                icon="pencil-outline"
                mode="text"
                style={styles.actionButton}
                contentStyle={styles.actionContent}
                onPress={() =>
                  navigation.navigate('IncomeForm', { incomeId: item.id })
                }
              >
                Editar
              </Button>
              <Button
                testID="btn-eliminar"
                accessibilityLabel={`Eliminar ingreso: ${item.description}`}
                icon="trash-can-outline"
                mode="text"
                textColor={theme.colors.error}
                loading={deletingId === item.id}
                disabled={deletingId === item.id}
                style={styles.actionButton}
                contentStyle={styles.actionContent}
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
        accessibilityLabel="Nuevo ingreso"
        icon="plus"
        size="medium"
        color={theme.colors.onPrimary}
        style={[
          styles.fab,
          { backgroundColor: theme.colors.primary },
        ]}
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
  incomeCard: {
    borderRadius: 16,
  },
  incomeContent: {
    paddingBottom: 4,
  },
  incomeHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  incomeIcon: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  incomeText: {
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
