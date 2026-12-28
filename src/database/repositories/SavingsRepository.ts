import { getDatabase } from '@database/sqlite';
import type {
  CreateManualSavingsMovementInput,
  IncorporateMonthlyResultInput,
  SavingsMovement,
  SavingsMovementType,
} from '@features/savings/types';
import {
  calculateSavingsBalance,
  validateMonthlyResultIncorporation,
  validateManualSavingsMovement,
} from '@features/savings/utils';
import { parseExpenseDate } from '@features/expenses/utils/date';

type SavingsMovementRow = {
  id: number;
  type: SavingsMovementType;
  amount: number;
  effect: 1 | -1;
  date: string;
  description: string;
  correction_of_id: number | null;
  source_month: string | null;
  source_result: number | null;
  source_formula: string | null;
  created_at: string;
};

export const SavingsRepository = {
  async findAll(): Promise<SavingsMovement[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<SavingsMovementRow>(
      `SELECT id, type, amount, effect, date, description, correction_of_id,
              source_month, source_result, source_formula, created_at
       FROM savings_movements ORDER BY date DESC, id DESC;`,
    );
    return rows.map(mapRow);
  },

  async getBalance(): Promise<number> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<{ balance: number | null }>(
      'SELECT SUM(amount * effect) AS balance FROM savings_movements;',
    );
    return row?.balance ?? 0;
  },

  async createManual(input: CreateManualSavingsMovementInput): Promise<SavingsMovement> {
    const database = await getDatabase();
    await database.execAsync('BEGIN IMMEDIATE;');
    try {
      const rows = await database.getAllAsync<SavingsMovementRow>(
        `SELECT id, type, amount, effect, date, description, correction_of_id,
                source_month, source_result, source_formula, created_at
         FROM savings_movements;`,
      );
      const validation = validateManualSavingsMovement(
        input,
        calculateSavingsBalance(rows.map(mapRow)),
      );
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const normalized = validation.input;
      const now = new Date().toISOString();
      const result = await database.runAsync(
        `INSERT INTO savings_movements (type, amount, effect, date, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?);`,
        [
          normalized.type,
          normalized.amount,
          normalized.type === 'contribution' ? 1 : -1,
          normalized.date,
          normalized.description,
          now,
        ],
      );
      await database.execAsync('COMMIT;');
      return {
        id: result.lastInsertRowId,
        type: normalized.type,
        amount: normalized.amount,
        effect: normalized.type === 'contribution' ? 1 : -1,
        date: normalized.date,
        description: normalized.description,
        createdAt: now,
      };
    } catch (error) {
      await database.execAsync('ROLLBACK;');
      throw error;
    }
  },

  async incorporateMonthlyResult(
    input: IncorporateMonthlyResultInput,
  ): Promise<SavingsMovement> {
    const database = await getDatabase();
    const validation = validateMonthlyResultIncorporation(input);
    if (!validation.valid) {
      throw new Error(validation.error);
    }
    await database.execAsync('BEGIN IMMEDIATE;');
    try {
      const now = new Date().toISOString();
      const result = await database.runAsync(
        `INSERT INTO savings_movements
         (type, amount, effect, date, description, source_month, source_result,
          source_formula, created_at)
         VALUES ('monthly_result', ?, 1, ?, ?, ?, ?, ?, ?);`,
        [
          input.amount,
          input.date,
          `Resultado familiar de ${input.sourceMonth}`,
          input.sourceMonth,
          input.sourceResult,
          'familyResult = ownResult + aportes familiares recibidos',
          now,
        ],
      );
      await database.execAsync('COMMIT;');
      return {
        id: result.lastInsertRowId,
        type: 'monthly_result',
        amount: input.amount,
        effect: 1,
        date: input.date,
        description: `Resultado familiar de ${input.sourceMonth}`,
        sourceMonth: input.sourceMonth,
        sourceResult: input.sourceResult,
        sourceFormula: 'familyResult = ownResult + aportes familiares recibidos',
        createdAt: now,
      };
    } catch (error) {
      await database.execAsync('ROLLBACK;');
      if (
        error instanceof Error &&
        /UNIQUE constraint failed/i.test(error.message)
      ) {
        throw new Error('El resultado de este mes ya fue incorporado al ahorro.');
      }
      throw error;
    }
  },

  async createCorrection(
    movement: SavingsMovement,
    description: string,
    date: string,
  ): Promise<SavingsMovement> {
    const parsedDate = parseExpenseDate(date);
    const normalizedDescription = description.trim();
    if (!parsedDate.valid) {
      throw new Error(parsedDate.error);
    }
    if (!normalizedDescription) {
      throw new Error('La descripción de la corrección es obligatoria.');
    }
    const database = await getDatabase();
    await database.execAsync('BEGIN IMMEDIATE;');
    try {
      const existing = await database.getFirstAsync<{ id: number }>(
        'SELECT id FROM savings_movements WHERE correction_of_id = ?;',
        [movement.id],
      );
      if (existing) {
        throw new Error('Este movimiento ya tiene una corrección registrada.');
      }
      const balanceRow = await database.getFirstAsync<{ balance: number | null }>(
        'SELECT SUM(amount * effect) AS balance FROM savings_movements;',
      );
      if (movement.effect === 1 && (balanceRow?.balance ?? 0) < movement.amount) {
        throw new Error('No se puede corregir el aporte porque el saldo ya fue utilizado.');
      }
      const now = new Date().toISOString();
      const result = await database.runAsync(
        `INSERT INTO savings_movements
         (type, amount, effect, date, description, correction_of_id, created_at)
         VALUES ('adjustment', ?, ?, ?, ?, ?, ?);`,
        [
          movement.amount,
          -movement.effect,
          parsedDate.date,
          normalizedDescription,
          movement.id,
          now,
        ],
      );
      await database.execAsync('COMMIT;');
      return {
        id: result.lastInsertRowId,
        type: 'adjustment',
        amount: movement.amount,
        effect: movement.effect === 1 ? -1 : 1,
        date: parsedDate.date,
        description: normalizedDescription,
        correctionOfId: movement.id,
        createdAt: now,
      };
    } catch (error) {
      await database.execAsync('ROLLBACK;');
      throw error;
    }
  },
};

function mapRow(row: SavingsMovementRow): SavingsMovement {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    effect: row.effect,
    date: row.date,
    description: row.description,
    correctionOfId: row.correction_of_id ?? undefined,
    sourceMonth: row.source_month ?? undefined,
    sourceResult: row.source_result ?? undefined,
    sourceFormula: row.source_formula ?? undefined,
    createdAt: row.created_at,
  };
}
