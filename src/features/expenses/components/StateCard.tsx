import { StyleSheet, View } from 'react-native';
import { Button, Card, Icon, Text, useTheme } from 'react-native-paper';

type StateCardVariant = 'empty' | 'error';

type Props = {
  actionIcon?: string;
  actionLabel?: string;
  actionMode?: 'contained' | 'outlined';
  icon: string;
  message: string;
  onAction?: () => void;
  title: string;
  variant?: StateCardVariant;
};

export function StateCard({
  actionIcon,
  actionLabel,
  actionMode = 'outlined',
  icon,
  message,
  onAction,
  title,
  variant = 'empty',
}: Props) {
  const theme = useTheme();
  const isError = variant === 'error';
  const badgeColor = isError
    ? theme.colors.errorContainer
    : theme.colors.primaryContainer;
  const iconColor = isError ? theme.colors.error : theme.colors.primary;

  return (
    <Card
      mode="outlined"
      style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
    >
      <Card.Content style={styles.content}>
        <View style={[styles.iconBadge, { backgroundColor: badgeColor }]}>
          <Icon source={icon} size={30} color={iconColor} />
        </View>
        <Text variant="titleMedium" style={styles.title}>
          {title}
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.message, { color: theme.colors.onSurfaceVariant }]}
        >
          {message}
        </Text>
        {actionLabel && onAction ? (
          <Button
            icon={actionIcon}
            mode={actionMode}
            onPress={onAction}
            style={styles.action}
          >
            {actionLabel}
          </Button>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
  },
  content: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  iconBadge: {
    alignItems: 'center',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
  },
  action: {
    marginTop: 4,
    maxWidth: '100%',
  },
});
