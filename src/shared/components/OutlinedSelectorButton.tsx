import { forwardRef } from 'react';
import { StyleSheet, TouchableOpacity, type View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';

type Props = {
  accessibilityHint?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  icon: string;
  label: string;
  onPress: () => void;
  testID?: string;
};

export const OutlinedSelectorButton = forwardRef<View, Props>(
  function OutlinedSelectorButton(
    {
      accessibilityHint,
      accessibilityLabel,
      disabled = false,
      icon,
      label,
      onPress,
      testID,
    },
    ref,
  ) {
    const theme = useTheme();

    return (
      <TouchableOpacity
        ref={ref}
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        activeOpacity={0.7}
        disabled={disabled}
        onPress={onPress}
        style={[
          styles.button,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
      >
        <Icon source={icon} size={18} color={theme.colors.onSurfaceVariant} />
        <Text variant="labelLarge" style={styles.label}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  },
);

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    maxWidth: '100%',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  label: {
    flexShrink: 1,
    minWidth: 0,
  },
});
