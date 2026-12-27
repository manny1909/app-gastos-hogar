import { useState } from 'react';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { ExpenseRepository, IncomeRepository } from '@database/repositories';
import { currentDate, expensesAndIncomesToCsv } from '@features/expenses/utils';

export function useExpenseExport() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const exportExpenses = async () => {
    setExporting(true);
    setError(null);
    setMessage(null);

    try {
      const expenses = await ExpenseRepository.findAll();
      const incomes = await IncomeRepository.findAll();

      if (expenses.length === 0 && incomes.length === 0) {
        setError('Todavía no hay ingresos ni gastos para exportar.');
        return false;
      }

      const directory = FileSystem.cacheDirectory;

      if (!directory) {
        throw new Error('No se encontró una carpeta temporal para el archivo.');
      }

      const uri = `${directory}movimientos-hogar-${currentDate()}.csv`;
      await FileSystem.writeAsStringAsync(
        uri,
        expensesAndIncomesToCsv(expenses, incomes),
        {
          encoding: FileSystem.EncodingType.UTF8,
        },
      );

      if (!(await Sharing.isAvailableAsync())) {
        throw new Error('Compartir archivos no está disponible en este dispositivo.');
      }

      await Sharing.shareAsync(uri, {
        dialogTitle: 'Exportar ingresos y gastos',
        mimeType: 'text/csv',
        UTI: 'public.comma-separated-values-text',
      });
      setMessage('El archivo CSV está listo para guardar o compartir.');
      return true;
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : 'No se pudo exportar el archivo.',
      );
      return false;
    } finally {
      setExporting(false);
    }
  };

  return { error, exportExpenses, exporting, message };
}
