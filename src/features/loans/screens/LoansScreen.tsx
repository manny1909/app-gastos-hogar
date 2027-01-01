import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  ActivityIndicator,
  Card,
  Icon,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '@app/navigation/AppNavigator';
import { StateCard } from '@features/expenses/components';
import { formatCurrency } from '@features/expenses/utils';
import { useLoans } from '../hooks';
import type { Loan, LoanDirection } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Loans'>;

type Filter = 'all' | LoanDirection;

export function LoansScreen({ navigation }: Props) {
  const theme = useTheme();
  const { error, loading, loans, refresh } = useLoans();
  const [filter, setFilter] = useState<Filter>('all');
  const [searchText, setSearchText] = useState('');

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const filteredLoans = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    return loans.filter((loan) => {
      if (filter !== 'all' && loan.direction !== filter) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        loan.person.toLowerCase().includes(query) ||
        (loan.description?.toLowerCase().includes(query) ?? false) ||
        loan.date.includes(query)
      );
    });
  }, [filter, loans, searchText]);

  const handleFilterChange = (value: string) => {
    if (value === 'all' || value === 'lent' || value === 'borrowed') {
      setFilter(value);
    }
  };

  const openLoan = (loan: Loan) => {
    navigation.navigate('LoanDetail', { loanId: loan.id });
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.loading}>
          <ActivityIndicator />
          <Text variant="bodyMedium">Cargando préstamos...</Text>
        </View>
      );
    }

    if (error) {
      return (
        <StateCard
          variant="error"
          icon="alert-circle-outline"
          title="No se pudieron cargar los préstamos"
          message={error}
          actionIcon="refresh"
          actionLabel="Reintentar"
          onAction={() => void refresh()}
        />
      );
    }

    if (searchText.trim()) {
      return (
        <View style={styles.empty}>
          <Icon
            source="magnify"
            size={32}
            color={theme.colors.onSurfaceVariant}
          />
          <Text variant="titleSmall">Sin resultados</Text>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            Prueba con otra persona, descripción o fecha.
          </Text>
        </View>
      );
    }

    const emptyMessage =
      filter === 'lent'
        ? 'Cuando prestes dinero, aquí verás lo que te deben.'
        : filter === 'borrowed'
          ? 'Cuando recibas dinero prestado, aquí verás lo que debes.'
          : 'Registra préstamos realizados o recibidos desde los formularios de gastos e ingresos.';

    return (
      <View style={styles.empty}>
        <Icon
          source="hand-coin-outline"
          size={32}
          color={theme.colors.onSurfaceVariant}
        />
        <Text variant="titleSmall">No hay préstamos</Text>
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {emptyMessage}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <FlatList
        data={filteredLoans}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={loading && loans.length > 0}
            onRefresh={() => void refresh()}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="headlineMedium" style={styles.title}>
              Préstamos
            </Text>

            <TextInput
              label="Buscar por persona, descripción o fecha"
              mode="outlined"
              value={searchText}
              onChangeText={setSearchText}
              left={<TextInput.Icon icon="magnify" />}
              accessibilityLabel="Buscar préstamos"
            />

            <SegmentedButtons
              value={filter}
              onValueChange={handleFilterChange}
              buttons={[
                { value: 'all', label: 'Todos' },
                { value: 'lent', label: 'Me deben' },
                { value: 'borrowed', label: 'Debo' },
              ]}
              style={styles.segmentedButtons}
            />

            {error && loans.length > 0 ? (
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.error }}
              >
                {error}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={renderEmpty}
        renderItem={({ item }) => (
          <LoanCard loan={item} onPress={() => openLoan(item)} />
        )}
      />
    </SafeAreaView>
  );
}

function LoanCard({
  loan,
  onPress,
}: {
  loan: Loan;
  onPress: () => void;
}) {
  const theme = useTheme();
  const isLent = loan.direction === 'lent';
  const balanceLabel = isLent ? 'Te deben' : 'Debes';

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
      onPress={onPress}
      accessibilityLabel={`Préstamo con ${loan.person}. ${balanceLabel} ${formatCurrency(loan.balance)}. ${loan.active ? 'Activo' : 'Finalizado'}.`}
      accessibilityHint="Abre el detalle del préstamo y sus pagos"
    >
      <Card.Content style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <View
            style={[
              styles.loanIcon,
              { backgroundColor: theme.colors.primaryContainer },
            ]}
          >
            <Icon
              source={isLent ? 'hand-coin-outline' : 'cash-refund'}
              size={24}
              color={theme.colors.primary}
            />
          </View>
          <View style={styles.cardHeaderText}>
            <Text variant="titleMedium">{loan.person}</Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {isLent ? 'Préstamo realizado' : 'Préstamo recibido'} ·{' '}
              {loan.date}
            </Text>
          </View>
        </View>

        {loan.description ? (
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            {loan.description}
          </Text>
        ) : null}

        <View style={styles.amounts}>
          <Text variant="bodyMedium">
            Total: {formatCurrency(loan.originalAmount)}
          </Text>
          <Text variant="bodyMedium">
            Pagado: {formatCurrency(loan.paidAmount)}
          </Text>
          <Text
            variant="titleLarge"
            style={[
              styles.balance,
              {
                color: loan.active
                  ? isLent
                    ? theme.colors.primary
                    : theme.colors.error
                  : theme.colors.onSurfaceVariant,
              },
            ]}
          >
            {balanceLabel}: {formatCurrency(loan.balance)}
          </Text>
        </View>

        <View style={styles.status}>
          <Icon
            source={loan.active ? 'progress-clock' : 'check-circle-outline'}
            size={20}
            color={
              loan.active ? theme.colors.primary : theme.colors.onSurfaceVariant
            }
          />
          <Text variant="bodySmall">
            {loan.active ? 'Activo' : 'Finalizado'}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 12,
    padding: 16,
    paddingBottom: 36,
  },
  header: {
    gap: 12,
    marginBottom: 4,
  },
  title: {
    flexShrink: 1,
    fontWeight: '700',
    minWidth: 0,
  },
  segmentedButtons: {
    marginTop: 4,
  },
  loading: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    justifyContent: 'center',
    minHeight: 180,
    paddingHorizontal: 24,
  },
  card: {
    borderRadius: 16,
  },
  cardContent: {
    gap: 10,
  },
  cardHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  loanIcon: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  cardHeaderText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  amounts: {
    gap: 2,
    minWidth: 0,
  },
  balance: {
    fontWeight: '700',
    marginTop: 4,
  },
  status: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
