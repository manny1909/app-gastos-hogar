import { useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Button,
  Card,
  Dialog,
  Icon,
  Portal,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import { getCategoryIconName } from '@features/expenses/utils';

import { useMovementHistory } from '../hooks';
import type { HistoryMovement } from '../types';
import {
  filterHistoryMovements,
  formatHistoryMovementAmount,
  getHistoryCategoryName,
  getHistoryMovementKey,
  getHistoryMovementTypeLabel,
  groupHistoryMovements,
} from '../utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'History'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function HistoryScreen({ navigation }: Props) {
  const theme = useTheme();
  const {
    actionError,
    deleteMovement,
    deletingKey,
    error,
    loadMovements,
    loading,
    movements,
  } = useMovementHistory();
  const [query, setQuery] = useState('');
  const [movementToDelete, setMovementToDelete] =
    useState<HistoryMovement | null>(null);

  useFocusEffect(
    useCallback(() => {
      void loadMovements();
    }, [loadMovements]),
  );

  const filteredMovements = useMemo(
    () => filterHistoryMovements(movements, query),
    [movements, query],
  );
  const sections = useMemo(
    () => groupHistoryMovements(filteredMovements),
    [filteredMovements],
  );

  const openMovement = (movement: HistoryMovement) => {
    if (movement.kind === 'expense') {
      navigation.navigate('ExpenseForm', { expenseId: movement.id });
      return;
    }

    navigation.navigate('IncomeForm', { incomeId: movement.id });
  };

  const typeLabel = movementToDelete
    ? getHistoryMovementTypeLabel(movementToDelete)
    : 'movimiento';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <SectionList
        sections={sections}
        keyExtractor={(item) => getHistoryMovementKey(item)}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Icon source="history" size={26} color={theme.colors.primary} />
              <Text
                accessibilityRole="header"
                variant="headlineMedium"
                style={styles.title}
              >
                Histórico
              </Text>
            </View>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Gastos e ingresos en una sola lista cronológica.
            </Text>
            <TextInput
              testID="history-search"
              accessibilityLabel="Buscar movimientos"
              accessibilityHint="Busca por descripción, categoría, tipo, fecha o valor"
              mode="outlined"
              placeholder="Buscar movimientos"
              value={query}
              onChangeText={setQuery}
              left={<TextInput.Icon icon="magnify" />}
              right={
                query ? (
                  <TextInput.Icon
                    accessibilityLabel="Limpiar búsqueda"
                    icon="close"
                    onPress={() => setQuery('')}
                  />
                ) : undefined
              }
            />
            {actionError ? (
              <Text
                accessibilityRole="alert"
                variant="bodyMedium"
                style={{ color: theme.colors.error }}
              >
                {actionError}
              </Text>
            ) : null}
            {error ? (
              <StateCard
                variant="error"
                icon="alert-circle-outline"
                title="No se pudo cargar el histórico"
                message={error}
                actionIcon="refresh"
                actionLabel="Reintentar"
                onAction={() => void loadMovements()}
              />
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text
            variant="titleSmall"
            style={[styles.sectionTitle, { color: theme.colors.onSurfaceVariant }]}
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => {
          const isExpense = item.kind === 'expense';
          const itemTypeLabel = getHistoryMovementTypeLabel(item);
          const categoryName = getHistoryCategoryName(item);
          const signedAmount = formatHistoryMovementAmount(item);
          const amountColor = isExpense
            ? theme.colors.error
            : theme.colors.primary;
          const badgeBackground = isExpense
            ? theme.colors.errorContainer
            : theme.colors.primaryContainer;
          const isDeleting = deletingKey === getHistoryMovementKey(item);

          return (
            <Card
              mode="outlined"
              style={[
                styles.movementCard,
                { borderColor: theme.colors.outlineVariant },
              ]}
              onPress={() => openMovement(item)}
              accessibilityLabel={`${itemTypeLabel}: ${item.description}. Categoría ${categoryName}. Fecha ${item.date}. ${signedAmount}.`}
              accessibilityHint="Abre el formulario para editar este movimiento"
            >
              <Card.Content style={styles.movementContent}>
                <View style={styles.movementRow}>
                  <View
                    style={[
                      styles.movementIcon,
                      { backgroundColor: theme.colors.primaryContainer },
                    ]}
                  >
                    <Icon
                      source={getCategoryIconName(
                        item.categoryName,
                        isExpense ? 'receipt-text-outline' : 'cash',
                      )}
                      size={22}
                      color={theme.colors.primary}
                    />
                  </View>
                  <View style={styles.movementText}>
                    <Text variant="titleSmall">{item.description}</Text>
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      {categoryName} · {item.date}
                    </Text>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: badgeBackground },
                      ]}
                    >
                      <Text
                        variant="labelSmall"
                        style={{ color: amountColor, fontWeight: '700' }}
                      >
                        {itemTypeLabel}
                      </Text>
                    </View>
                  </View>
                  <Text
                    variant="titleSmall"
                    style={[styles.amount, { color: amountColor }]}
                  >
                    {signedAmount}
                  </Text>
                </View>
              </Card.Content>
              <Card.Actions style={styles.cardActions}>
                <Button
                  testID="btn-editar"
                  mode="text"
                  icon="pencil-outline"
                  accessibilityLabel={`Editar ${itemTypeLabel.toLowerCase()}: ${item.description}`}
                  style={styles.actionButton}
                  contentStyle={styles.actionContent}
                  onPress={() => openMovement(item)}
                >
                  Editar
                </Button>
                <Button
                  testID="btn-eliminar"
                  mode="text"
                  icon="trash-can-outline"
                  textColor={theme.colors.error}
                  accessibilityLabel={`Eliminar ${itemTypeLabel.toLowerCase()}: ${item.description}`}
                  loading={isDeleting}
                  disabled={isDeleting}
                  style={styles.actionButton}
                  contentStyle={styles.actionContent}
                  onPress={() => setMovementToDelete(item)}
                >
                  Eliminar
                </Button>
              </Card.Actions>
            </Card>
          );
        }}
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator />
              <Text variant="bodyMedium">Cargando movimientos...</Text>
            </View>
          ) : error ? null : query.trim() ? (
            <StateCard
              icon="magnify"
              title="No encontramos coincidencias"
              message="Prueba con otra descripción, categoría, tipo, fecha o valor."
            />
          ) : (
            <StateCard
              icon="calendar-month-outline"
              title="Aún no hay movimientos"
              message="Los gastos e ingresos que registres aparecerán aquí, ordenados por fecha."
            />
          )
        }
      />

      <Portal>
        <Dialog
          visible={movementToDelete !== null}
          onDismiss={() => setMovementToDelete(null)}
        >
          <Dialog.Title>Eliminar {typeLabel.toLowerCase()}</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              {movementToDelete
                ? `¿Eliminar "${movementToDelete.description}"?`
                : '¿Eliminar este movimiento?'}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              mode="outlined"
              onPress={() => setMovementToDelete(null)}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.error}
              textColor={theme.colors.onError}
              onPress={async () => {
                if (!movementToDelete) {
                  return;
                }

                const target = movementToDelete;
                setMovementToDelete(null);
                await deleteMovement(target);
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
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  header: {
    gap: 12,
    marginBottom: 8,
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
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
    marginTop: 8,
  },
  movementCard: {
    borderRadius: 16,
    marginBottom: 10,
  },
  movementContent: {
    paddingBottom: 6,
  },
  movementRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  movementIcon: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  movementText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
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
  empty: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
});
