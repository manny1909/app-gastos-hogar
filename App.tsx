import { AppProviders } from '@app/AppProviders';
import { ExpensesScreen } from '@features/expenses/ExpensesScreen';

export default function App() {
  return (
    <AppProviders>
      <ExpensesScreen />
    </AppProviders>
  );
}
