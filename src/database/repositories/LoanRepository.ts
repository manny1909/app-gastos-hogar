import type * as SQLite from 'expo-sqlite';

import { getDatabase } from '@database/sqlite';
import type {
  CreateBorrowedLoanInput,
  CreateLentLoanInput,
  CreateRecoveryInput,
  CreateRepaymentInput,
  Loan,
  LoanDirection,
  LoanPayment,
  LoanPaymentType,
  MonthSpecialOperations,
  OutstandingTotals,
} from '@features/loans/types';
import {
  deriveLoanBalance,
  validateLoanInput,
  validateLoanPayment,
} from '@features/loans/utils';

type LoanRow = {
  id: number;
  direction: LoanDirection;
  person: string;
  date: string;
  original_amount: number;
  description: string | null;
  expense_id: number | null;
  income_id: number | null;
  created_at: string;
};

type LoanPaymentRow = {
  id: number;
  loan_id: number;
  type: LoanPaymentType;
  date: string;
  amount: number;
  description: string | null;
  expense_id: number | null;
  income_id: number | null;
  created_at: string;
};

const LOAN_COLUMNS = `
  id,
  direction,
  person,
  date,
  original_amount,
  description,
  expense_id,
  income_id,
  created_at
`;

const PAYMENT_COLUMNS = `
  id,
  loan_id,
  type,
  date,
  amount,
  description,
  expense_id,
  income_id,
  created_at
`;

function mapPaymentRow(row: LoanPaymentRow): LoanPayment {
  return {
    id: row.id,
    loanId: row.loan_id,
    type: row.type,
    date: row.date,
    amount: row.amount,
    description: row.description ?? undefined,
    expenseId: row.expense_id ?? undefined,
    incomeId: row.income_id ?? undefined,
    createdAt: row.created_at,
  };
}

function buildLoan(loanRow: LoanRow, payments: LoanPayment[]): Loan {
  const { paidAmount, balance, active } = deriveLoanBalance(
    loanRow.original_amount,
    payments.map((payment) => payment.amount),
  );

  return {
    id: loanRow.id,
    direction: loanRow.direction,
    person: loanRow.person,
    date: loanRow.date,
    originalAmount: loanRow.original_amount,
    description: loanRow.description ?? undefined,
    expenseId: loanRow.expense_id ?? undefined,
    incomeId: loanRow.income_id ?? undefined,
    paidAmount,
    balance,
    active,
    createdAt: loanRow.created_at,
    payments,
  };
}

function normalizeOperationKey(value: string): string {
  const operationKey = value.trim();

  if (!operationKey) {
    throw new Error('No se pudo identificar la operación. Inténtalo de nuevo.');
  }

  return operationKey;
}

async function findLoanIdByOperationKey(
  database: SQLite.SQLiteDatabase,
  operationKey: string,
): Promise<number | null> {
  const row = await database.getFirstAsync<{ id: number }>(
    'SELECT id FROM loans WHERE operation_key = ? LIMIT 1;',
    [operationKey],
  );

  return row?.id ?? null;
}

async function findPaymentLoanIdByOperationKey(
  database: SQLite.SQLiteDatabase,
  operationKey: string,
): Promise<number | null> {
  const row = await database.getFirstAsync<{ loan_id: number }>(
    'SELECT loan_id FROM loan_payments WHERE operation_key = ? LIMIT 1;',
    [operationKey],
  );

  return row?.loan_id ?? null;
}

async function loadPaymentsForLoan(
  database: SQLite.SQLiteDatabase,
  loanId: number,
): Promise<LoanPayment[]> {
  const rows = await database.getAllAsync<LoanPaymentRow>(
    `SELECT ${PAYMENT_COLUMNS}
     FROM loan_payments
     WHERE loan_id = ?
     ORDER BY date DESC, id DESC;`,
    [loanId],
  );

  return rows.map(mapPaymentRow);
}

async function loadPaymentsForLoans(
  database: SQLite.SQLiteDatabase,
  loanIds: number[],
): Promise<Map<number, LoanPayment[]>> {
  const paymentsByLoan = new Map<number, LoanPayment[]>();

  if (loanIds.length === 0) {
    return paymentsByLoan;
  }

  const placeholders = loanIds.map(() => '?').join(', ');
  const rows = await database.getAllAsync<LoanPaymentRow>(
    `SELECT ${PAYMENT_COLUMNS}
     FROM loan_payments
     WHERE loan_id IN (${placeholders})
     ORDER BY loan_id ASC, date DESC, id DESC;`,
    loanIds,
  );

  for (const row of rows) {
    const payment = mapPaymentRow(row);
    const existing = paymentsByLoan.get(payment.loanId) ?? [];
    existing.push(payment);
    paymentsByLoan.set(payment.loanId, existing);
  }

  return paymentsByLoan;
}

async function findLoanById(
  database: SQLite.SQLiteDatabase,
  id: number,
): Promise<Loan | null> {
  const row = await database.getFirstAsync<LoanRow>(
    `SELECT ${LOAN_COLUMNS} FROM loans WHERE id = ?;`,
    [id],
  );

  if (!row) {
    return null;
  }

  const payments = await loadPaymentsForLoan(database, id);
  return buildLoan(row, payments);
}

async function findLoanRow(
  database: SQLite.SQLiteDatabase,
  id: number,
): Promise<LoanRow | null> {
  return database.getFirstAsync<LoanRow>(
    `SELECT ${LOAN_COLUMNS} FROM loans WHERE id = ?;`,
    [id],
  );
}

type SpecialCategoryRow = {
  id: number;
  name: string;
  nature: string;
  income_origin: string | null;
  behavior: string | null;
};

async function loadSpecialCategory(
  database: SQLite.SQLiteDatabase,
  systemKey: string,
): Promise<SpecialCategoryRow> {
  const category = await database.getFirstAsync<SpecialCategoryRow>(
    `
      SELECT id, name, nature, income_origin, behavior
      FROM categories
      WHERE system_key = ?;
    `,
    [systemKey],
  );

  if (!category || category.nature !== 'special') {
    throw new Error(
      'No se encontró la categoría especial de préstamo. Vuelve a abrir la aplicación.',
    );
  }

  return category;
}

async function loadLoansWithPayments(
  database: SQLite.SQLiteDatabase,
  loanRows: LoanRow[],
): Promise<Loan[]> {
  const paymentsByLoan = await loadPaymentsForLoans(
    database,
    loanRows.map((row) => row.id),
  );

  return loanRows.map((row) =>
    buildLoan(row, paymentsByLoan.get(row.id) ?? []),
  );
}

export const LoanRepository = {
  async createLent(input: CreateLentLoanInput): Promise<Loan> {
    const validation = validateLoanInput({
      person: input.person,
      date: input.date,
      amount: input.amount,
      description: input.description,
    });

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const operationKey = normalizeOperationKey(input.operationKey);
    const database = await getDatabase();
    const now = new Date().toISOString();
    let loanId = 0;

    await database.withExclusiveTransactionAsync(async (txn) => {
      const previousId = await findLoanIdByOperationKey(txn, operationKey);

      if (previousId != null) {
        loanId = previousId;
        return;
      }

      const expenseDescription =
        validation.description ?? `Préstamo a ${validation.person}`;
      const category = await loadSpecialCategory(txn, 'loan_lent');

      const expenseResult = await txn.runAsync(
        `INSERT INTO expenses (
          date, description, amount, category_id, classification,
          comparison_group, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, NULL, ?, ?);`,
        [
          validation.date,
          expenseDescription,
          input.amount,
          category.id,
          input.classification,
          now,
          now,
        ],
      );

      const loanResult = await txn.runAsync(
        `INSERT INTO loans (
          direction, person, date, original_amount, description, expense_id,
          created_at, operation_key
        )
        VALUES ('lent', ?, ?, ?, ?, ?, ?, ?);`,
        [
          validation.person,
          validation.date,
          input.amount,
          validation.description ?? null,
          expenseResult.lastInsertRowId,
          now,
          operationKey,
        ],
      );

      loanId = loanResult.lastInsertRowId;
    });

    const loan = await findLoanById(await getDatabase(), loanId);

    if (!loan) {
      throw new Error('No se pudo crear el préstamo.');
    }

    return loan;
  },

  async createBorrowed(input: CreateBorrowedLoanInput): Promise<Loan> {
    const validation = validateLoanInput({
      person: input.person,
      date: input.date,
      amount: input.amount,
      description: input.description,
    });

    if (!validation.valid) {
      throw new Error(validation.error);
    }

    const operationKey = normalizeOperationKey(input.operationKey);
    const database = await getDatabase();
    const now = new Date().toISOString();
    let loanId = 0;

    await database.withExclusiveTransactionAsync(async (txn) => {
      const previousId = await findLoanIdByOperationKey(txn, operationKey);

      if (previousId != null) {
        loanId = previousId;
        return;
      }

      const incomeDescription =
        validation.description ?? `Préstamo recibido de ${validation.person}`;
      const category = await loadSpecialCategory(txn, 'loan_borrowed');
      const origin =
        category.income_origin === 'family' ? 'family' : 'own';
      const behavior = category.behavior ?? 'loan_borrowed';

      const incomeResult = await txn.runAsync(
        `INSERT INTO incomes (
          date, description, amount, category, origin, category_id, behavior,
          observation, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          validation.date,
          incomeDescription,
          input.amount,
          'other',
          origin,
          category.id,
          behavior,
          null,
          now,
          now,
        ],
      );

      const loanResult = await txn.runAsync(
        `INSERT INTO loans (
          direction, person, date, original_amount, description, income_id,
          created_at, operation_key
        )
        VALUES ('borrowed', ?, ?, ?, ?, ?, ?, ?);`,
        [
          validation.person,
          validation.date,
          input.amount,
          validation.description ?? null,
          incomeResult.lastInsertRowId,
          now,
          operationKey,
        ],
      );

      loanId = loanResult.lastInsertRowId;
    });

    const loan = await findLoanById(await getDatabase(), loanId);

    if (!loan) {
      throw new Error('No se pudo crear el préstamo.');
    }

    return loan;
  },

  async createRecovery(input: CreateRecoveryInput): Promise<Loan> {
    const operationKey = normalizeOperationKey(input.operationKey);
    const database = await getDatabase();
    const now = new Date().toISOString();
    let loanId = 0;

    await database.withExclusiveTransactionAsync(async (txn) => {
      const previousLoanId = await findPaymentLoanIdByOperationKey(
        txn,
        operationKey,
      );

      if (previousLoanId != null) {
        loanId = previousLoanId;
        return;
      }

      const loanRow = await findLoanRow(txn, input.loanId);

      if (!loanRow) {
        throw new Error('El préstamo no existe.');
      }

      if (loanRow.direction !== 'lent') {
        throw new Error(
          'Solo puedes registrar recuperaciones de préstamos que hiciste.',
        );
      }

      const payments = await loadPaymentsForLoan(txn, loanRow.id);
      const balance = deriveLoanBalance(
        loanRow.original_amount,
        payments.map((payment) => payment.amount),
      );

      if (!balance.active) {
        throw new Error('El préstamo ya está finalizado.');
      }

      const validation = validateLoanPayment(
        {
          date: input.date,
          amount: input.amount,
          operationKey,
        },
        balance.balance,
      );

      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const description =
        input.description?.trim() ||
        `Recuperación de préstamo de ${loanRow.person}`;

      const category = await loadSpecialCategory(txn, 'loan_recovery');
      const origin =
        category.income_origin === 'family' ? 'family' : 'own';
      const behavior = category.behavior ?? 'loan_recovery';

      const incomeResult = await txn.runAsync(
        `INSERT INTO incomes (
          date, description, amount, category, origin, category_id, behavior,
          observation, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          validation.date,
          description,
          input.amount,
          'other',
          origin,
          category.id,
          behavior,
          input.observation?.trim() || null,
          now,
          now,
        ],
      );

      await txn.runAsync(
        `INSERT INTO loan_payments (
          loan_id, type, date, amount, description, income_id,
          operation_key, created_at
        )
        VALUES (?, 'recovery', ?, ?, ?, ?, ?, ?);`,
        [
          loanRow.id,
          validation.date,
          input.amount,
          description,
          incomeResult.lastInsertRowId,
          operationKey,
          now,
        ],
      );

      loanId = loanRow.id;
    });

    const loan = await findLoanById(await getDatabase(), loanId);

    if (!loan) {
      throw new Error('No se pudo registrar la recuperación.');
    }

    return loan;
  },

  async createRepayment(input: CreateRepaymentInput): Promise<Loan> {
    const operationKey = normalizeOperationKey(input.operationKey);
    const database = await getDatabase();
    const now = new Date().toISOString();
    let loanId = 0;

    await database.withExclusiveTransactionAsync(async (txn) => {
      const previousLoanId = await findPaymentLoanIdByOperationKey(
        txn,
        operationKey,
      );

      if (previousLoanId != null) {
        loanId = previousLoanId;
        return;
      }

      const loanRow = await findLoanRow(txn, input.loanId);

      if (!loanRow) {
        throw new Error('El préstamo no existe.');
      }

      if (loanRow.direction !== 'borrowed') {
        throw new Error(
          'Solo puedes registrar devoluciones de préstamos que recibiste.',
        );
      }

      const payments = await loadPaymentsForLoan(txn, loanRow.id);
      const balance = deriveLoanBalance(
        loanRow.original_amount,
        payments.map((payment) => payment.amount),
      );

      if (!balance.active) {
        throw new Error('El préstamo ya está finalizado.');
      }

      const validation = validateLoanPayment(
        {
          date: input.date,
          amount: input.amount,
          operationKey,
        },
        balance.balance,
      );

      if (!validation.valid) {
        throw new Error(validation.error);
      }

      const description =
        input.description?.trim() ||
        input.observation?.trim() ||
        `Devolución de préstamo de ${loanRow.person}`;

      const category = await loadSpecialCategory(txn, 'loan_repayment');
      const expenseResult = await txn.runAsync(
        `INSERT INTO expenses (
          date, description, amount, category_id, classification,
          comparison_group, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, NULL, ?, ?);`,
        [
          validation.date,
          description,
          input.amount,
          category.id,
          input.classification,
          now,
          now,
        ],
      );

      await txn.runAsync(
        `INSERT INTO loan_payments (
          loan_id, type, date, amount, description, expense_id,
          operation_key, created_at
        )
        VALUES (?, 'repayment', ?, ?, ?, ?, ?, ?);`,
        [
          loanRow.id,
          validation.date,
          input.amount,
          description,
          expenseResult.lastInsertRowId,
          operationKey,
          now,
        ],
      );

      loanId = loanRow.id;
    });

    const loan = await findLoanById(await getDatabase(), loanId);

    if (!loan) {
      throw new Error('No se pudo registrar la devolución.');
    }

    return loan;
  },

  async findAll(): Promise<Loan[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<LoanRow>(
      `SELECT ${LOAN_COLUMNS}
       FROM loans
       ORDER BY direction ASC, date DESC, id DESC;`,
    );

    return loadLoansWithPayments(database, rows);
  },

  async findById(id: number): Promise<Loan | null> {
    return findLoanById(await getDatabase(), id);
  },

  async findActiveByDirection(direction: LoanDirection): Promise<Loan[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<LoanRow>(
      `SELECT ${LOAN_COLUMNS}
       FROM loans
       WHERE direction = ?
       ORDER BY date DESC, id DESC;`,
      [direction],
    );

    const loans = await loadLoansWithPayments(database, rows);
    return loans.filter((loan) => loan.active);
  },

  async getMonthSpecialOperations(
    month: string,
  ): Promise<MonthSpecialOperations> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<MonthSpecialOperations>(
      `SELECT
        (SELECT COUNT(*) FROM loans
         WHERE direction = 'lent' AND strftime('%Y-%m', date) = ?) AS lent,
        (SELECT COUNT(*) FROM loans
         WHERE direction = 'borrowed' AND strftime('%Y-%m', date) = ?) AS borrowed,
        (SELECT COUNT(*) FROM loan_payments
         WHERE type = 'recovery' AND strftime('%Y-%m', date) = ?) AS recovered,
        (SELECT COUNT(*) FROM loan_payments
         WHERE type = 'repayment' AND strftime('%Y-%m', date) = ?) AS repaid;`,
      [month, month, month, month],
    );

    return {
      lent: row?.lent ?? 0,
      borrowed: row?.borrowed ?? 0,
      recovered: row?.recovered ?? 0,
      repaid: row?.repaid ?? 0,
    };
  },

  async getOutstandingTotals(): Promise<OutstandingTotals> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<{
      direction: LoanDirection;
      original_amount: number;
      paid_amount: number;
    }>(
      `SELECT
        l.direction,
        l.original_amount,
        COALESCE(SUM(p.amount), 0) AS paid_amount
       FROM loans l
       LEFT JOIN loan_payments p ON p.loan_id = l.id
       GROUP BY l.id, l.direction, l.original_amount;`,
    );

    let owedToUser = 0;
    let owedByUser = 0;

    for (const row of rows) {
      const { balance } = deriveLoanBalance(row.original_amount, [
        row.paid_amount,
      ]);

      if (row.direction === 'lent') {
        owedToUser += balance;
      } else {
        owedByUser += balance;
      }
    }

    return {
      owedToUser,
      owedByUser,
    };
  },

  async removePaymentWithLinkedMovement(paymentId: number): Promise<void> {
    const database = await getDatabase();

    await database.withExclusiveTransactionAsync(async (txn) => {
      const payment = await txn.getFirstAsync<{
        id: number;
        expense_id: number | null;
        income_id: number | null;
      }>(
        `SELECT id, expense_id, income_id
         FROM loan_payments
         WHERE id = ?;`,
        [paymentId],
      );

      if (!payment) {
        throw new Error('El pago no existe.');
      }

      await txn.runAsync('DELETE FROM loan_payments WHERE id = ?;', [paymentId]);

      if (payment.expense_id != null) {
        await txn.runAsync('DELETE FROM expenses WHERE id = ?;', [
          payment.expense_id,
        ]);
      }

      if (payment.income_id != null) {
        await txn.runAsync('DELETE FROM incomes WHERE id = ?;', [
          payment.income_id,
        ]);
      }
    });
  },

  async removeLoanWithoutPayments(loanId: number): Promise<void> {
    const database = await getDatabase();

    await database.withExclusiveTransactionAsync(async (txn) => {
      const loan = await txn.getFirstAsync<{
        id: number;
        expense_id: number | null;
        income_id: number | null;
      }>(
        `SELECT id, expense_id, income_id
         FROM loans
         WHERE id = ?;`,
        [loanId],
      );

      if (!loan) {
        throw new Error('El préstamo no existe.');
      }

      const payment = await txn.getFirstAsync<{ id: number }>(
        'SELECT id FROM loan_payments WHERE loan_id = ? LIMIT 1;',
        [loanId],
      );

      if (payment) {
        throw new Error(
          'No se puede eliminar un préstamo con pagos registrados.',
        );
      }

      await txn.runAsync('DELETE FROM loans WHERE id = ?;', [loanId]);

      if (loan.expense_id != null) {
        await txn.runAsync('DELETE FROM expenses WHERE id = ?;', [
          loan.expense_id,
        ]);
      }

      if (loan.income_id != null) {
        await txn.runAsync('DELETE FROM incomes WHERE id = ?;', [
          loan.income_id,
        ]);
      }
    });
  },
};
