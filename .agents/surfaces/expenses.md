# Expenses Android app

## Scope and mode

Android household-expense app; Operate. Redesign the existing expense screens around the user-confirmed reference `design/Propuesta Verde Natural_ App de Gastos Hogar.png`. Keep working offline and preserve persisted records.

## Audience and task

People with varied levels of technology experience need to record household expenses quickly and review spending by month and category. Main actions are adding/editing an expense, finding past expenses, understanding category totals, and managing categories.

## Constraints and states

Keep Expo, React Native, TypeScript strict, React Native Paper, React Navigation and SQLite repositories. Use versioned migrations and preserve existing categories and expenses. Cover loading, empty, errors, long labels and touch accessibility. Default categories must be seeded idempotently on a new install; upgrades must not overwrite or duplicate user categories.

## Direction contract

THESIS: Make household spending easy to scan and quick to record, using the user-approved “Propuesta A — Verde Natural” reference rather than a generic finance dashboard.

OWN-WORLD: Carry the reference’s green palette, clear Roboto/Material hierarchy, restrained rounded surfaces, category colors and recognizable household/category icons through light and dark schemes; keep Android-native controls and navigation.

STORY: The user sees the selected month’s total and category picture, records an expense with minimal friction, and can reach chronological history, category summary and category management without losing existing records.

FIRST VIEWPORT: Show app navigation and the current month selector first, then its total and category breakdown, followed by recent expenses and a clear add-expense action.

FORM: Pinned by the user’s confirmation of `design/Propuesta Verde Natural_ App de Gastos Hogar.png`; seed: none (pinned).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Resolved implementation choice

Export all saved expenses to a local CSV compatible with Excel and use Android's native share/save sheet. Label it CSV, not `.xlsx`.
