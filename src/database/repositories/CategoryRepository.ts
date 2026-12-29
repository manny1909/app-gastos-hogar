import { getDatabase } from '@database/sqlite';
import {
  CATEGORY_NATURES,
  HOUSEHOLD_COMPARISON_GROUPS,
  INCOME_BEHAVIORS,
  type Category,
  type CategoryBehavior,
  type CategoryIncomeOrigin,
  type CategoryNature,
  type ExpenseClassification,
  type HouseholdComparisonGroup,
} from '@features/expenses/types';

type CategoryRow = {
  id: number;
  name: string;
  nature: string | null;
  classification: string | null;
  income_origin: string | null;
  behavior: string | null;
  comparison_group: string | null;
  is_system: number | null;
  active: number | null;
  system_key: string | null;
};

const CATEGORY_COLUMNS = `
  id,
  name,
  nature,
  classification,
  income_origin,
  behavior,
  comparison_group,
  is_system,
  active,
  system_key
`;

export type CreateCategoryInput = {
  name: string;
  nature: CategoryNature;
  classification?: ExpenseClassification | null;
  incomeOrigin?: CategoryIncomeOrigin | null;
  behavior?: CategoryBehavior | null;
  comparisonGroup?: HouseholdComparisonGroup | null;
  active?: boolean;
};

export type UpdateCategoryInput = CreateCategoryInput;

type NormalizedCategoryInput = {
  name: string;
  nature: CategoryNature;
  classification: ExpenseClassification | null;
  incomeOrigin: CategoryIncomeOrigin | null;
  behavior: CategoryBehavior | null;
  comparisonGroup: HouseholdComparisonGroup | null;
  active: boolean;
};

export const CategoryRepository = {
  async create(input: CreateCategoryInput): Promise<Category> {
    const database = await getDatabase();
    const normalized = validateCategoryInput(input);
    await assertNameAvailable(database, normalized.name);

    const result = await database.runAsync(
      `
        INSERT INTO categories (
          name,
          nature,
          classification,
          income_origin,
          behavior,
          comparison_group,
          is_system,
          active,
          system_key
        )
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, NULL);
      `,
      [
        normalized.name,
        normalized.nature,
        normalized.classification,
        normalized.incomeOrigin,
        normalized.behavior,
        normalized.comparisonGroup,
        normalized.active ? 1 : 0,
      ],
    );

    return {
      id: result.lastInsertRowId,
      name: normalized.name,
      nature: normalized.nature,
      classification: normalized.classification ?? undefined,
      incomeOrigin: normalized.incomeOrigin ?? undefined,
      behavior: normalized.behavior ?? undefined,
      comparisonGroup: normalized.comparisonGroup ?? undefined,
      isSystem: false,
      active: normalized.active,
    };
  },

  async update(id: number, input: UpdateCategoryInput): Promise<Category> {
    const database = await getDatabase();
    const existing = await database.getFirstAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE id = ?;`,
      [id],
    );

    if (!existing) {
      throw new Error('La categoría ya no existe.');
    }

    if (existing.nature === 'special' || existing.system_key?.startsWith('loan_')) {
      throw new Error(
        'Las categorías especiales de préstamo no se pueden modificar.',
      );
    }

    const normalized = validateCategoryInput(input);
    const existingNature = mapNature(existing.nature) ?? 'expense';
    const isSystem = Boolean(existing.is_system);

    if (isSystem && normalized.nature !== existingNature) {
      throw new Error(
        'La naturaleza de una categoría del sistema no se puede cambiar.',
      );
    }

    if (!isSystem && normalized.nature !== existingNature) {
      const usage = await countCategoryUsage(database, id);

      if (usage > 0) {
        throw new Error(
          'No se puede cambiar la naturaleza de una categoría que ya tiene movimientos asociados.',
        );
      }
    }

    await assertNameAvailable(database, normalized.name, id);

    await database.runAsync(
      `
        UPDATE categories
        SET
          name = ?,
          nature = ?,
          classification = ?,
          income_origin = ?,
          behavior = ?,
          comparison_group = ?,
          active = ?
        WHERE id = ?;
      `,
      [
        normalized.name,
        normalized.nature,
        normalized.classification,
        normalized.incomeOrigin,
        normalized.behavior,
        normalized.comparisonGroup,
        normalized.active ? 1 : 0,
        id,
      ],
    );

    return {
      id,
      name: normalized.name,
      nature: normalized.nature,
      classification: normalized.classification ?? undefined,
      incomeOrigin: normalized.incomeOrigin ?? undefined,
      behavior: normalized.behavior ?? undefined,
      comparisonGroup: normalized.comparisonGroup ?? undefined,
      isSystem,
      active: normalized.active,
      systemKey: existing.system_key ?? undefined,
    };
  },

  async remove(id: number): Promise<void> {
    const database = await getDatabase();
    const category = await database.getFirstAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE id = ?;`,
      [id],
    );

    if (!category) {
      throw new Error('La categoría ya no existe.');
    }

    if (category.is_system || category.nature === 'special') {
      throw new Error('No se puede eliminar una categoría del sistema.');
    }

    const usage = await countCategoryUsage(database, id);

    if (usage > 0) {
      throw new Error(
        `No se puede eliminar “${category.name}” porque tiene movimientos asociados. Cambia la categoría de esos movimientos primero.`,
      );
    }

    await database.runAsync('DELETE FROM categories WHERE id = ?;', [id]);
  },

  async findAll(): Promise<Category[]> {
    const database = await getDatabase();
    const rows = await database.getAllAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories ORDER BY name ASC;`,
    );

    return rows.map(mapCategoryRow);
  },

  async findByNature(
    nature: CategoryNature,
    options: { includeInactive?: boolean } = {},
  ): Promise<Category[]> {
    const database = await getDatabase();
    const rows = options.includeInactive
      ? await database.getAllAsync<CategoryRow>(
          `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE nature = ? ORDER BY name ASC;`,
          [nature],
        )
      : await database.getAllAsync<CategoryRow>(
          `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE nature = ? AND active = 1 ORDER BY name ASC;`,
          [nature],
        );

    return rows.map(mapCategoryRow);
  },

  async findById(id: number): Promise<Category | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE id = ?;`,
      [id],
    );

    return row ? mapCategoryRow(row) : null;
  },

  async findBySystemKey(systemKey: string): Promise<Category | null> {
    const database = await getDatabase();
    const row = await database.getFirstAsync<CategoryRow>(
      `SELECT ${CATEGORY_COLUMNS} FROM categories WHERE system_key = ?;`,
      [systemKey],
    );

    return row ? mapCategoryRow(row) : null;
  },
};

function normalizeName(rawName: string): string {
  const name = rawName.trim();

  if (!name) {
    throw new Error('Escribe un nombre para la categoría.');
  }

  if (name.length > 40) {
    throw new Error('El nombre no puede tener más de 40 caracteres.');
  }

  return name;
}

function validateCategoryInput(
  input: CreateCategoryInput,
): NormalizedCategoryInput {
  const name = normalizeName(input.name);

  if (!CATEGORY_NATURES.includes(input.nature)) {
    throw new Error('Selecciona la naturaleza de la categoría.');
  }

  if (input.nature === 'special') {
    throw new Error(
      'Las categorías especiales de préstamo son administradas por el sistema.',
    );
  }

  const active = input.active !== false;

  if (input.nature === 'expense') {
    if (
      input.classification !== 'personal' &&
      input.classification !== 'household'
    ) {
      throw new Error(
        'Selecciona si la categoría de gasto es Personal o Del hogar.',
      );
    }

    if (
      input.comparisonGroup != null &&
      !HOUSEHOLD_COMPARISON_GROUPS.includes(input.comparisonGroup)
    ) {
      throw new Error('Selecciona un grupo de comparación válido.');
    }

    return {
      name,
      nature: 'expense',
      classification: input.classification,
      incomeOrigin: null,
      behavior: null,
      comparisonGroup: input.comparisonGroup ?? null,
      active,
    };
  }

  if (input.incomeOrigin !== 'own' && input.incomeOrigin !== 'family') {
    throw new Error('Selecciona si el ingreso es propio o familiar.');
  }

  if (
    !input.behavior ||
    !INCOME_BEHAVIORS.includes(
      input.behavior as (typeof INCOME_BEHAVIORS)[number],
    )
  ) {
    throw new Error(
      'Selecciona cómo se cuenta este ingreso: base, adicional o aporte familiar.',
    );
  }

  if (input.incomeOrigin === 'own' && input.behavior === 'family_contribution') {
    throw new Error(
      'Un ingreso propio no puede ser un aporte familiar. Cambia el origen o el comportamiento.',
    );
  }

  if (input.incomeOrigin === 'family' && input.behavior === 'base') {
    throw new Error(
      'Un aporte familiar no puede ser un ingreso base. Selecciona aporte familiar o adicional.',
    );
  }

  return {
    name,
    nature: 'income',
    classification: null,
    incomeOrigin: input.incomeOrigin,
    behavior: input.behavior,
    comparisonGroup: null,
    active,
  };
}

async function countCategoryUsage(
  database: Awaited<ReturnType<typeof getDatabase>>,
  id: number,
): Promise<number> {
  const row = await database.getFirstAsync<{ count: number }>(
    `
      SELECT COUNT(*) AS count
      FROM (
        SELECT 1 FROM expenses WHERE category_id = ?
        UNION ALL
        SELECT 1 FROM incomes WHERE category_id = ?
      );
    `,
    [id, id],
  );

  return row?.count ?? 0;
}

async function assertNameAvailable(
  database: Awaited<ReturnType<typeof getDatabase>>,
  name: string,
  exceptId?: number,
) {
  const existing = await database.getFirstAsync<{ id: number }>(
    `
      SELECT id
      FROM categories
      WHERE lower(trim(name)) = lower(trim(?))
        AND (? IS NULL OR id <> ?)
      LIMIT 1;
    `,
    [name, exceptId ?? null, exceptId ?? null],
  );

  if (existing) {
    throw new Error('Ya existe una categoría con ese nombre.');
  }
}

function mapCategoryRow(row: CategoryRow): Category {
  const nature = mapNature(row.nature) ?? 'expense';

  return {
    id: row.id,
    name: row.name,
    nature,
    classification: mapClassification(row.classification),
    incomeOrigin: mapIncomeOrigin(row.income_origin),
    behavior: mapBehavior(row.behavior),
    comparisonGroup: mapComparisonGroup(row.comparison_group),
    isSystem: Boolean(row.is_system),
    active: row.active == null ? true : Boolean(row.active),
    systemKey: row.system_key ?? undefined,
  };
}

function mapNature(value: string | null): CategoryNature | undefined {
  return value === 'expense' || value === 'income' || value === 'special'
    ? value
    : undefined;
}

function mapClassification(
  value: string | null,
): ExpenseClassification | undefined {
  return value === 'personal' || value === 'household' ? value : undefined;
}

function mapIncomeOrigin(
  value: string | null,
): CategoryIncomeOrigin | undefined {
  return value === 'own' || value === 'family' ? value : undefined;
}

function mapBehavior(value: string | null): CategoryBehavior | undefined {
  if (
    value === 'normal' ||
    value === 'base' ||
    value === 'additional' ||
    value === 'family_contribution' ||
    value === 'loan_lent' ||
    value === 'loan_borrowed' ||
    value === 'loan_recovery' ||
    value === 'loan_repayment'
  ) {
    return value;
  }

  return undefined;
}

function mapComparisonGroup(
  value: string | null,
): HouseholdComparisonGroup | undefined {
  return value === 'Alimentación' ||
    value === 'Servicios' ||
    value === 'Salud' ||
    value === 'Otros'
    ? value
    : undefined;
}
