import { useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Card,
  Icon,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import type { ExpenseWithCategory } from '@database/repositories/ExpenseRepository';
import { StateCard } from '@features/expenses/components';
import { useExpensesList } from '@features/expenses/hooks';
import {
  currentDate,
  formatCurrency,
  getExpenseClassificationLabel,
  parseExpenseDate,
} from '@features/expenses/utils';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'History'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

type HistorySection = {
  title: string;
  data: ExpenseWithCategory[];
};

export function HistoryScreen({ navigation }: Props) {
  const theme = useTheme();
  const { error, expenses, loadExpenses, loading } = useExpensesList();
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      void loadExpenses();
    }, [loadExpenses]),
  );

  const filteredExpenses = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('es-CO');

    if (!normalizedQuery) {
      return expenses;
    }

    return expenses.filter((expense) =>
      [
        expense.description,
        expense.categoryName ?? 'Sin categoría',
        getExpenseClassificationLabel(expense.classification),
        expense.date,
        formatCurrency(expense.amount),
      ].some((value) => value.toLocaleLowerCase('es-CO').includes(normalizedQuery)),
    );
  }, [expenses, query]);

  const sections = useMemo(() => groupByDate(filteredExpenses), [filteredExpenses]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="headlineMedium" style={styles.title}>
              Histórico
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Busca por descripción, categoría, clasificación, fecha o valor.
            </Text>
            <TextInput
              testID="history-search"
              accessibilityLabel="Buscar gastos"
              mode="outlined"
              placeholder="Buscar en tus gastos"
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
            {error ? (
              <StateCard
                variant="error"
                icon="alert-circle-outline"
                title="No se pudo cargar el histórico"
                message={error}
                actionIcon="refresh"
                actionLabel="Reintentar"
                onAction={() => void loadExpenses()}
              />
            ) : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text
            variant="titleMedium"
            style={[styles.sectionTitle, { color: theme.colors.primary }]}
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => (
          <Card
            mode="outlined"
            style={styles.expenseCard}
            onPress={() =>
              navigation.navigate('ExpenseForm', { expenseId: item.id })
            }
          >
            <Card.Content style={styles.expenseRow}>
              <View
                style={[
                  styles.expenseIcon,
                  { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Icon
                  source="receipt-text-outline"
                  size={22}
                  color={theme.colors.primary}
                />
              </View>
              <View style={styles.expenseText}>
                <Text variant="titleSmall">{item.description}</Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Categoría: {item.categoryName ?? 'Sin categoría'}
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Clasificación: {getExpenseClassificationLabel(item.classification)}
                </Text>
              </View>
              <Text variant="titleSmall">{formatCurrency(item.amount)}</Text>
            </Card.Content>
          </Card>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator />
              <Text variant="bodyMedium">Cargando gastos...</Text>
            </View>
          ) : error ? null : query.trim() ? (
            <StateCard
              icon="magnify"
              title="No encontramos coincidencias"
              message="Prueba con otra palabra, fecha o valor."
            />
          ) : (
            <StateCard
              icon="calendar-month-outline"
              title="Aún no hay gastos"
              message="Los gastos que registres aparecerán aquí, ordenados por fecha."
            />
          )
        }
      />
    </SafeAreaView>
  );
}

function groupByDate(expenses: ExpenseWithCategory[]): HistorySection[] {
  const sections = new Map<string, ExpenseWithCategory[]>();

  for (const expense of expenses) {
    const title = formatDateHeading(expense.date);
    const items = sections.get(title);

    if (items) {
      items.push(expense);
    } else {
      sections.set(title, [expense]);
    }
  }

  return Array.from(sections, ([title, data]) => ({ title, data }));
}

function formatDateHeading(value: string): string {
  if (!parseExpenseDate(value).valid) {
    return `Fecha no válida · ${value.slice(0, 40)}`;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const today = currentDate();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = `${yesterday.getFullYear()}-${String(
    yesterday.getMonth() + 1,
  ).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  if (value === today) {
    return 'Hoy';
  }

  if (value === yesterdayKey) {
    return 'Ayer';
  }

  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 10,
    padding: 20,
    paddingBottom: 28,
  },
  header: {
    gap: 12,
    marginBottom: 8,
  },
  title: {
    fontWeight: '700',
  },
  sectionTitle: {
    marginBottom: 8,
    marginTop: 8,
  },
  expenseCard: {
    borderRadius: 12,
    marginBottom: 8,
  },
  expenseRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  expenseIcon: {
    alignItems: 'center',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  expenseText: {
    flex: 1,
    gap: 3,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
});
