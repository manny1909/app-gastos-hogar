import { StyleSheet, View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';

import type { ClassificationTotals } from '@features/expenses/utils';
import { formatCurrency } from '@features/expenses/utils';

type Props = {
  totals: ClassificationTotals;
};

export function ClassificationTotalsCard({ totals }: Props) {
  const theme = useTheme();

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">Totales por clasificación</Text>
        <TotalRow label="Personal" value={totals.personal} />
        <TotalRow label="Del hogar" value={totals.household} />
        <TotalRow label="Sin clasificar" value={totals.unclassified} />
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Los gastos históricos sin clasificación se muestran aparte.
        </Text>
      </Card.Content>
    </Card>
  );
}

function TotalRow({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.row}>
      <Text variant="bodyMedium" style={styles.label}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.value}>
        {formatCurrency(value)}
      </Text>
    </View>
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
});
