import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';

import {
  ExpensesScreen,
  MoreScreen,
  SummaryScreen,
} from '@features/expenses';
import { HistoryScreen } from '@features/history';
import { IncomesScreen } from '@features/incomes';
import type { MainTabParamList } from './AppNavigator';

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcons = {
  Home: 'receipt-text-outline',
  History: 'calendar-month-outline',
  Summary: 'chart-donut',
  More: 'dots-horizontal-circle-outline',
  Incomes: 'cash',
} as const;

export function MainTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons
            name={tabIcons[route.name]}
            size={size}
            color={color}
          />
        ),
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
          height: 64 + insets.bottom,
          paddingBottom: Math.max(6, insets.bottom),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={ExpensesScreen}
        options={{ tabBarLabel: 'Gastos' }}
      />
      <Tab.Screen
        name="Incomes"
        component={IncomesScreen}
        options={{ tabBarLabel: 'Ingresos' }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{ tabBarLabel: 'Histórico' }}
      />
      <Tab.Screen
        name="Summary"
        component={SummaryScreen}
        options={{ tabBarLabel: 'Resumen' }}
      />
      <Tab.Screen
        name="More"
        component={MoreScreen}
        options={{ tabBarLabel: 'Más' }}
      />
    </Tab.Navigator>
  );
}
