import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Card,
  Icon,
  RadioButton,
  Text,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  MainTabParamList,
  RootStackParamList,
} from '@app/navigation/AppNavigator';
import { useThemePreference } from '@app/providers/ThemePreferenceProvider';
import type { ThemePreference } from '@app/theme/preference';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'More'>,
  NativeStackScreenProps<RootStackParamList, 'MainTabs'>
>;

export function MoreScreen({ navigation }: Props) {
  const theme = useTheme();
  const { preference, ready, setPreference } = useThemePreference();
  const [themeError, setThemeError] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);

  const handleThemeChange = async (value: string) => {
    if (value !== 'system' && value !== 'light' && value !== 'dark') {
      return;
    }

    setSavingTheme(true);
    setThemeError(false);

    try {
      await setPreference(value as ThemePreference);
    } catch {
      setThemeError(true);
    } finally {
      setSavingTheme(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineMedium" style={styles.title}>
          Más opciones
        </Text>
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          Configura cómo organizas y guardas tus gastos.
        </Text>

        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
        >
          <Card.Content style={styles.appearanceContent}>
            <View style={styles.appearanceText}>
              <Text variant="titleMedium">Tema de la aplicación</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Elige claro, oscuro o usa el tema del dispositivo.
              </Text>
            </View>
            <RadioButton.Group
              value={preference}
              onValueChange={(value) => void handleThemeChange(value)}
            >
              <RadioButton.Item
                label="Automático (tema del dispositivo)"
                value="system"
                disabled={!ready || savingTheme}
              />
              <RadioButton.Item
                label="Claro"
                value="light"
                disabled={!ready || savingTheme}
              />
              <RadioButton.Item
                label="Oscuro"
                value="dark"
                disabled={!ready || savingTheme}
              />
            </RadioButton.Group>
            {themeError ? (
              <Text variant="bodySmall" style={{ color: theme.colors.error }}>
                No se pudo guardar el tema. Inténtalo de nuevo.
              </Text>
            ) : null}
          </Card.Content>
        </Card>

        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
          onPress={() => navigation.navigate('Categories')}
        >
          <Card.Content style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="shape-outline"
                size={22}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.cardText}>
              <Text variant="titleMedium">Gestionar categorías</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Agrega, cambia o elimina categorías.
              </Text>
            </View>
            <Icon
              source="chevron-right"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Card.Content>
        </Card>

        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
          onPress={() => navigation.navigate('Loans')}
        >
          <Card.Content style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="hand-coin-outline"
                size={22}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.cardText}>
              <Text variant="titleMedium">Préstamos</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Revisa lo que te deben y lo que debes.
              </Text>
            </View>
            <Icon
              source="chevron-right"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Card.Content>
        </Card>

        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
          onPress={() => navigation.navigate('Savings')}
        >
          <Card.Content style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="piggy-bank-outline"
                size={22}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.cardText}>
              <Text variant="titleMedium">Ahorro</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Registra aportes, retiros y revisa tu saldo disponible.
              </Text>
            </View>
            <Icon
              source="chevron-right"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Card.Content>
        </Card>

        <Card
          mode="outlined"
          style={[styles.card, { borderColor: theme.colors.outlineVariant }]}
          onPress={() => navigation.navigate('Export')}
        >
          <Card.Content style={styles.row}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="file-export-outline"
                size={22}
                color={theme.colors.primary}
              />
            </View>
            <View style={styles.cardText}>
              <Text variant="titleMedium">Exportar gastos</Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Guarda una copia para abrirla en una hoja de cálculo.
              </Text>
            </View>
            <Icon
              source="chevron-right"
              size={24}
              color={theme.colors.onSurfaceVariant}
            />
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    gap: 12,
    padding: 24,
  },
  title: {
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    marginTop: 8,
  },
  row: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 16,
    minHeight: 72,
  },
  iconBadge: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  cardText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  appearanceContent: {
    gap: 12,
  },
  appearanceText: {
    gap: 4,
    minWidth: 0,
  },
});
