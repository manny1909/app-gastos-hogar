import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
  ExpenseFormScreen,
  ExpensesScreen,
  ExportScreen,
  HistoryScreen,
  MonthDetailScreen,
} from '@features/expenses';

export type RootStackParamList = {
  Expenses: undefined;
  ExpenseForm: { expenseId?: number } | undefined;
  History: undefined;
  MonthDetail: { month: string };
  Export: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Expenses">
        <Stack.Screen
          name="Expenses"
          component={ExpensesScreen}
          options={{ title: 'Gastos' }}
        />
        <Stack.Screen
          name="ExpenseForm"
          component={ExpenseFormScreen}
          options={{ title: 'Nuevo gasto' }}
        />
        <Stack.Screen
          name="History"
          component={HistoryScreen}
          options={{ title: 'Historico' }}
        />
        <Stack.Screen
          name="MonthDetail"
          component={MonthDetailScreen}
          options={({ route }) => ({
            title: `Gastos del mes`,
          })}
        />
        <Stack.Screen
          name="Export"
          component={ExportScreen}
          options={{ title: 'Exportar' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
