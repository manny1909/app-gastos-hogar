import { StyleSheet, View } from 'react-native';
import { Card, Text, useTheme } from 'react-native-paper';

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

type Props = {
  breakdown: CategoryBreakdown[];
  title?: string;
};

export function CategoryBreakdownCard({
  breakdown,
  title = 'Por categoría',
}: Props) {
  const theme = useTheme();
  const chartColors = theme.dark ? darkChartColors : lightChartColors;

  if (breakdown.length === 0) {
    return null;
  }

  return (
    <Card mode="outlined" style={styles.card}>
      <Card.Content style={styles.content}>
        <Text variant="titleMedium">{title}</Text>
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
        {breakdown.map((item, index) => (
          <View key={item.name} style={styles.row}>
            <View
              style={[
                styles.colorDot,
                { backgroundColor: chartColors[index % chartColors.length] },
              ]}
            />
            <View style={styles.name}>
              <Text variant="bodyMedium">{item.name}</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {formatPercentage(item.percentage)}
              </Text>
            </View>
            <Text variant="bodyMedium">{formatCurrency(item.total)}</Text>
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
    gap: 14,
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
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  colorDot: {
    borderRadius: 6,
    height: 12,
    width: 12,
  },
  name: {
    flex: 1,
  },
});
