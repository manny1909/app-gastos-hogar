import { StyleSheet, View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';

import type {
  FamilyComparison,
  HouseholdSpendingSummary,
} from '@features/expenses/utils';
import { formatCurrency } from '@features/expenses/utils';

type SpendingProps = {
  summary: HouseholdSpendingSummary;
};

export function HouseholdRealSpendingCard({ summary }: SpendingProps) {
  const theme = useTheme();

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">Gasto real del hogar</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Gastos clasificados como Del hogar en las categorías de comparación.
          Cada compra se cuenta una sola vez, aunque la haya pagado otra persona.
        </Text>

        {summary.categories.map((row) => (
          <View key={row.category} style={styles.row}>
            <Text variant="bodyMedium" style={styles.label}>
              {row.category}
            </Text>
            <Text variant="bodyMedium" style={styles.value}>
              {formatCurrency(row.total)}
            </Text>
          </View>
        ))}

        <View style={[styles.row, styles.totalRow]}>
          <Text variant="titleMedium" style={styles.label}>
            Total del hogar
          </Text>
          <Text variant="titleMedium" style={styles.value}>
            {formatCurrency(summary.total)}
          </Text>
        </View>

        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          No incluye gastos personales, gastos sin clasificar ni categorías fuera
          de la comparación (Vivienda, Transporte).
        </Text>
      </Card.Content>
    </Card>
  );
}

type ComparisonProps = {
  comparison: FamilyComparison;
};

export function FamilyContributionComparisonCard({
  comparison,
}: ComparisonProps) {
  const theme = useTheme();
  const differenceLabel =
    comparison.status === 'equal'
      ? 'Sin diferencia'
      : formatCurrency(Math.abs(comparison.difference));

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">Aportes familiares y gasto del hogar</Text>

        <View style={styles.row}>
          <Text variant="bodyMedium" style={styles.label}>
            Aportes familiares recibidos
          </Text>
          <Text variant="bodyMedium" style={styles.value}>
            {formatCurrency(comparison.familyContributions)}
          </Text>
        </View>
        <View style={styles.row}>
          <Text variant="bodyMedium" style={styles.label}>
            Gasto real del hogar
          </Text>
          <Text variant="bodyMedium" style={styles.value}>
            {formatCurrency(comparison.householdSpending)}
          </Text>
        </View>
        <View style={[styles.row, styles.totalRow]}>
          <Text variant="titleMedium" style={styles.label}>
            Diferencia
          </Text>
          <Text variant="titleMedium" style={styles.value}>
            {differenceLabel}
          </Text>
        </View>

        <Text variant="bodyMedium">{comparison.statusLabel}</Text>
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Es un resultado informativo: no crea ingresos, gastos, ahorro ni deuda.
          Tampoco representa dinero disponible o ahorrado.
        </Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
  },
  content: {
    gap: 10,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    justifyContent: 'space-between',
  },
  label: {
    flexShrink: 1,
    minWidth: 0,
  },
  value: {
    flexShrink: 1,
    maxWidth: '100%',
    textAlign: 'right',
  },
  totalRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
});
