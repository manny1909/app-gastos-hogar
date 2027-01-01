import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from 'react-native-paper';

import {
  CategoriesScreen,
  ExpenseFormScreen,
  ExportScreen,
  MonthDetailScreen,
} from '@features/expenses';
import { IncomeFormScreen, IncomesScreen } from '@features/incomes';
import { LoanDetailScreen, LoansScreen } from '@features/loans';
import { SavingsScreen } from '@features/savings';
import { MainTabs } from './MainTabs';

export type RootStackParamList = {
  MainTabs: undefined;
  ExpenseForm: { expenseId?: number } | undefined;
  IncomeForm: { incomeId?: number } | undefined;
  Incomes: undefined;
  MonthDetail: { month: string };
  Categories: undefined;
  Export: undefined;
  Savings: { month?: string; familyResult?: number } | undefined;
  Loans: undefined;
  LoanDetail: { loanId: number } | undefined;
};

export type MainTabParamList = {
  Home: undefined;
  History: undefined;
  Summary: undefined;
  More: undefined;
  Incomes: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const theme = useTheme();
  const navigationTheme = {
    ...DefaultTheme,
    dark: theme.dark,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.onSurface,
      border: theme.colors.outlineVariant,
      notification: theme.colors.error,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="MainTabs"
        screenOptions={{
          contentStyle: { backgroundColor: theme.colors.background },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.onSurface,
          headerTitleStyle: {
            color: theme.colors.onSurface,
            fontWeight: '700',
          },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ExpenseForm"
          component={ExpenseFormScreen}
          options={{ title: 'Nuevo gasto' }}
        />
        <Stack.Screen
          name="IncomeForm"
          component={IncomeFormScreen}
          options={{ title: 'Nuevo ingreso' }}
        />
        <Stack.Screen
          name="Incomes"
          component={IncomesScreen}
          options={{ title: 'Ingresos' }}
        />
        <Stack.Screen
          name="MonthDetail"
          component={MonthDetailScreen}
          options={{ title: 'Gastos del mes' }}
        />
        <Stack.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{ title: 'Categorías' }}
        />
        <Stack.Screen
          name="Export"
          component={ExportScreen}
          options={{ title: 'Exportar' }}
        />
        <Stack.Screen
          name="Savings"
          component={SavingsScreen}
          options={{ title: 'Ahorro' }}
        />
        <Stack.Screen
          name="Loans"
          component={LoansScreen}
          options={{ title: 'Préstamos' }}
        />
        <Stack.Screen
          name="LoanDetail"
          component={LoanDetailScreen}
          options={{ title: 'Detalle del préstamo' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
