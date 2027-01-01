import { StyleSheet, View } from 'react-native';
import { Card, Icon, Text, useTheme } from 'react-native-paper';

import type { CategoryBreakdown } from '@features/expenses/utils';
import { formatCurrency, formatPercentage } from '@features/expenses/utils';

const lightChartColors = [
  '#1B5E43',
  '#4CAF77',
  '#B47B00',
  '#2C7A8B',
  '#7356A8',
  '#B75B4B',
];
const darkChartColors = [
  '#66BB6A',
  '#8CCF9E',
  '#F4C95D',
  '#82C7DC',
  '#B8A4EB',
  '#FF9C85',
];

const categoryIcons: Record<string, string> = {
  Alimentación: 'silverware-fork-knife',
  Vivienda: 'home-outline',
  Transporte: 'bus',
  Servicios: 'lightning-bolt-outline',
  Salud: 'medical-bag',
  Otros: 'cart-outline',
};

type Props = {
  breakdown: CategoryBreakdown[];
  showDistributionBar?: boolean;
  title?: string;
};

export function CategoryBreakdownCard({
  breakdown,
  showDistributionBar = true,
  title = 'Por categoría',
}: Props) {
  const theme = useTheme();
  const chartColors = theme.dark ? darkChartColors : lightChartColors;

  if (breakdown.length === 0) {
    return null;
  }

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">{title}</Text>
        {showDistributionBar ? (
          <View
            accessibilityRole="summary"
            accessibilityLabel="Distribución de gastos por categoría"
            style={[
              styles.stackedBar,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            {breakdown.map((item, index) => (
              <View
                key={item.name}
                style={[
                  styles.segment,
                  {
                    backgroundColor: chartColors[index % chartColors.length],
                    flex: item.percentage,
                  },
                ]}
              />
            ))}
          </View>
        ) : null}
        {breakdown.map((item, index) => (
          <View key={item.name} style={styles.row}>
            <Icon
              source={categoryIcons[item.name] ?? 'tag-outline'}
              size={22}
              color={chartColors[index % chartColors.length]}
            />
            <View style={styles.name}>
              <View style={styles.labelRow}>
                <Text variant="bodyMedium" style={styles.categoryName}>
                  {item.name}
                </Text>
                <Text
                  variant="bodySmall"
                  style={[styles.percentage, { color: theme.colors.onSurfaceVariant }]}
                >
                  {formatPercentage(item.percentage)}
                </Text>
              </View>
            </View>
            <Text variant="bodyMedium" style={styles.amount}>
              {formatCurrency(item.total)}
            </Text>
          </View>
        ))}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
  },
  content: {
    gap: 12,
  },
  stackedBar: {
    borderRadius: 4,
    flexDirection: 'row',
    height: 12,
    overflow: 'hidden',
  },
  segment: {
    minWidth: 2,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  categoryName: {
    flexShrink: 1,
    minWidth: 0,
  },
  percentage: {
    flexShrink: 1,
    textAlign: 'right',
  },
  amount: {
    flexShrink: 1,
    maxWidth: '100%',
    textAlign: 'right',
  },
  labelRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
});
