import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, Text, useTheme } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { useMonthlyHistory } from '@features/expenses/hooks';
import { formatCurrency, formatMonthName } from '@features/expenses/utils';

type Props = NativeStackScreenProps<RootStackParamList, 'History'>;

export function HistoryScreen({ navigation }: Props) {
  const theme = useTheme();
  const { error, loading, summaries, loadMonthlySummaries } =
    useMonthlyHistory();

  useFocusEffect(
    useCallback(() => {
      void loadMonthlySummaries();
    }, [loadMonthlySummaries]),
  );

  const totalAllMonths = summaries.reduce((sum, summary) => sum + summary.total, 0);
  const showSummary = summaries.length > 0 || (!loading && !error);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={summaries}
        keyExtractor={(item) => item.month}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="headlineMedium" style={styles.title}>
              Histórico mensual
            </Text>

            {showSummary ? (
              <Card mode="outlined" style={styles.summaryCard}>
                <Card.Content style={styles.summaryContent}>
                  <Text
                    variant="labelLarge"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Total histórico
                  </Text>
                  <Text variant="headlineSmall">
                    {formatCurrency(totalAllMonths)}
                  </Text>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {summaries.length}{' '}
                    {summaries.length === 1 ? 'mes' : 'meses'} con gastos
                  </Text>
                </Card.Content>
              </Card>
            ) : null}

            {error ? (
              <Card mode="outlined" style={styles.errorCard}>
                <Card.Content style={styles.errorContent}>
                  <Text
                    variant="bodyMedium"
                    style={{ color: theme.colors.error }}
                  >
                    {error}
                  </Text>
                  <Button
                    icon="refresh"
                    mode="outlined"
                    onPress={() => void loadMonthlySummaries()}
                  >
                    Reintentar
                  </Button>
                </Card.Content>
              </Card>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <Card
            mode="outlined"
            style={styles.monthCard}
            onPress={() =>
              navigation.navigate('MonthDetail', { month: item.month })
            }
          >
            <Card.Content style={styles.monthContent}>
              <View style={styles.monthHeader}>
                <View style={styles.monthText}>
                  <Text variant="titleMedium">
                    {formatMonthName(item.month)}
                  </Text>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    {item.count} {item.count === 1 ? 'gasto' : 'gastos'}
                  </Text>
                </View>
                <Text variant="titleMedium">
                  {formatCurrency(item.total)}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.loadingState}>
              <Text variant="bodyMedium">Cargando histórico...</Text>
            </View>
          ) : error ? null : (
            <Card mode="outlined" style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <Text variant="titleMedium">No hay meses con gastos</Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Crea gastos para visualizar el histórico mensual.
                </Text>
              </Card.Content>
            </Card>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  listContent: {
    padding: 24,
    paddingBottom: 24,
    gap: 16,
  },
  header: {
    gap: 12,
  },
  title: {
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 8,
  },
  summaryContent: {
    gap: 6,
  },
  errorCard: {
    borderRadius: 8,
  },
  errorContent: {
    gap: 12,
  },
  monthCard: {
    borderRadius: 8,
  },
  monthContent: {
    paddingBottom: 8,
  },
  monthHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  monthText: {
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
});
