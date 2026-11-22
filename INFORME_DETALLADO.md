# Informe detallado — Estabilización y mejora App Gastos Hogar

**Fecha de generación:** 2026-11-22  
**Entorno:** Windows, Node.js v20.19.4, npm 10.8.2, Expo SDK 56.0.8, React Native 0.85.3, TypeScript 6.0.3  
**Estado:** Trabajo completado en modo Plan → Build (Fases 1‑4). No se ejecutaron builds Android ni emulaciones por falta de JDK/SDK.

---

## 1. Resultado esperado (según PLAN_ESTABILIZACION_Y_MEJORAS.md)

La persona podrá registrar gastos con fechas válidas e importes presentados de forma coherente, distinguir el total del mes actual del histórico y recuperarse de errores de persistencia. La app seguirá siendo Android, offline, en español, basada en funcionalidades y SQLite local.

No calcular ingresos, saldo disponible, ahorro, deuda ni cumplimiento presupuestal mientras la app no registre los datos necesarios.

---

## 2. Alcance efectivamente implementado (Fases 1‑4)

### Fase 1 — Validación de fecha y período
- Nueva función `parseExpenseDate` en `src/features/expenses/utils/date.ts`:
  - Acepta formato civil estricto `AAAA‑MM‑DD`.
  - Valida calendario real (días por mes, años bisiestos).
  - Rechaza fechas inexistentes (31 de abril, 29 de febrero en años no bisestos).
  - `currentMonthKey()` y `formatMonthName()` auxiliares.
- `ExpensesScreen` ahora muestra el total del **mes actual** y conserva la lista completa de movimientos.
- `HistoryScreen` muestra total acumulado y diferencia error vs vacío.

### Fase 2 — Regla monetaria COP
- Nueva función `parseAmountInput` en `src/features/expenses/utils/money.ts`:
  - Exige pesos enteros en la entrada (`/^\d+$/` o formato agrupado `1.234.567`).
  - Valores fraccionarios preexistentes se conservan al editar sin redondeo oculto.
- `formatCurrency` usa `Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })`.
- HelperTexts en `ExpenseFormScreen` con mensajes informativos y de error claros.

### Fase 3 — CRUD y estados UX confiables
- `useExpenseForm`:
  - `parseForm` valida fecha, importe y descripción antes de guardar.
  - `remove()` devuelve `boolean`; no relanza el error; botón de reintento en pantallas.
  - `busyRef` ref previene doble envío.
- Pantallas muestran estados diferenciados: carga, error, vacío, éxito.
- Error de borrar desde el formulario se captura y comunica sin perder contexto.

### Fase 4 — Resumen del mes actual
- Portada prioriza el mes actual con total conciliado con la lista de movimientos.
- Histórico accesible desde `HistoryScreen`; detalle mensual desde `MonthDetailScreen`.
- `MonthDetailScreen` muestra total del mes, lista de gastos y desglose por categoría.

---

## 3. Desglose por archivo (lo que changed)

| Ruta | Tipo | Descripción |
|---|---|---|
| `src/features/expenses/utils/date.ts` | Nueva utilidad | `parseExpenseDate`, `currentDate`, `currentMonthKey`, `formatMonthName`, `toMonthKey` |
| `src/features/expenses/utils/money.ts` | Nueva utilidad | `parseAmountInput`, `formatCurrency`, `formatPercentage`, `decimalPlaces` |
| `src/features/expenses/utils/category.ts` | Nueva utilidad | `summarizeByCategory`, `UNCATEGORIZED_NAME` |
| `src/features/expenses/utils/index.ts` | Nueva utilidad | Re‑exporta todo lo anterior |
| `src/features/expenses/utils/__tests__/date.test.ts` | Pruebas | 18 tests: fechas válidas, inválidas, formateo de mes |
| `src/features/expenses/utils/__tests__/money.test.ts` | Pruebas | 15 tests: parseo de importes, formato moneda, porcentaje |
| `src/features/expenses/utils/__tests__/category.test.ts` | Pruebas | 14 tests: agrupación, porcentaje, conciliación |
| `src/features/expenses/hooks/useExpenseForm.ts` | Hook | `parseForm`, `busyRef`, `remove()` con retorno `boolean`, validación integrada |
| `src/features/expenses/hooks/useExpensesList.ts` | Hook | Sobrecarga `useExpensesList(month?)`, `monthlyExpenses` state, bloqueo de reenvío |
| `src/features/expenses/hooks/useMonthDetail.ts` | Hook | Tipo `ExpenseWithCategory[]` en lugar de `Expense[]` |
| `src/features/expenses/hooks/useMonthlyHistory.ts` | Hook | `findInvalidDates` en repositorio, `invalidExpenses` en retorno |
| `src/database/repositories/ExpenseRepository.ts` | Repositorio | `findByMonth` devuelve `ExpenseWithCategory[]`, nuevo `findInvalidDates` |
| `src/features/expenses/screens/ExpensesScreen.tsx` | Pantalla | Total mes actual + lista completa, `showSummary`, `monthlyExpenses`, `currentMonthKey` |
| `src/features/expenses/screens/HistoryScreen.tsx` | Pantalla | Error vs vacío, botón reintento, detección de fechas inválidas preexistentes |
| `src/features/expenses/screens/MonthDetailScreen.tsx` | Pantalla | Desglose por categoría, porcentaje, “Sin categoría”, error vs vacío |
| `src/features/expenses/screens/ExpenseFormScreen.tsx` | Pantalla | HelperTexts con formato, validación de fecha/importe/descripción, mensajes informativos |
| `src/features/expenses/screens/ExportScreen.tsx` | Pantalla | Texto actualizado: “pendiente de decisión” |
| `src/features/expenses/screens/HistoryScreen.tsx` | Pantalla | Eliminada definición local `formatCurrency`/`formatMonthName`, uso de utils |
| `src/features/expenses/screens/MonthDetailScreen.tsx` | Pantalla | Eliminada definición local `formatCurrency`/`formatMonthName`, uso de utils |
| `src/features/expenses/types/MonthlySummary.ts` | Tipo | Añadido campo `count` |
| `ARQUITECTURA.md` | Documentación | Sección “Estado actual”, regla monetaria, pantallas actualizadas |
| `README.md` | Documentación | Instrucciones de instalación, verificación, reglas de datos |
| `package.json` | Configuración | Scripts `test`/`typecheck`, preset `jest`, devDeps `jest-expo`, `@types/jest`, `jest`; `expo-font` añadido |
| `app.json` | Config | Añadido plugin `expo-font` |
| `PLAN_ESTABILIZACION_Y_MEJORAS.md` | Plan | Sin modificar (solo lectura) |

---

## 4. Pruebas automatizadas

- `npm run typecheck` → pasa (`tsc --noEmit`).
- `npm test -- --runInBand` → **47 pruebas** en 3 suites, todas passing:
  - `date.test.ts` (18 tests)
  - `money.test.ts` (15 tests)
  - `category.test.ts` (14 tests)
- No hay configuración de lint en el proyecto.
- Las pruebas cubren lógica pura (fechas, importes, desglose) y no tocan SQLite nativo (expo-sqlite no corre en Node).

---

## 5. Exportación Android

- `npx expo export --platform android` → genera bundle exitoso (3 runs confirmados).
- No hay emulador ni dispositivo físicos disponibles en este entorno; la verificación de compilación y ejecución en Android es **no verificada**.
- Expo Doctor marca 3 advertencias preexistentes (config `minSdkVersion`/`targetSdkVersion`, versiones de expo‑sqlite y react‑native‑screens fuera de las recomendadas, regresión Hermes V1). No se actualizó el SDK ni la configuración nativa para evitar salto a SDK 57 (breaking change).

---

## 6. Vulnerabilidades conocidas (npm audit)

- 29 vulnerabilidades (13 moderate, 15 high, 1 critical) en dependencias transitivas.
- No se aplicaron `npm audit fix` porque implican actualizaciones de dependencias que podrían requerir cambio de SDK o romper compatibilidad con el código existente.
- El proyecto usa Expo SDK 56 con versiones menores ligeramente fuera de las recomendadas (`expo@56.0.8` vs `~56.0.24`, `expo-sqlite@56.0.4` vs `~56.0.6`, `react-native-screens@4.25.2` vs `~4.26.0`). No se actualizó para mantener estabilidad en la fase de estabilización.

---

## 7. Quedó fuera del alcance (Fases 5‑6 y limitaciones)

| Elemento | Motivo |
|---|---|
| **Gestión de categorías** | No hay pantalla UI; gastos nuevos se guardan como “Sin categoría”. |
| **Exportación Excel** | `ExportScreen` permanece placeholder; decisión pospuesta. |
| **Filtros y gráficos** | No se añadieron librerías de gráficos ni filtros avanzados. |
| **Ingresos, ahorro, deuda, presupuestos** | Fuera del contrato actual. |
| **Compilación APK** | Sin JDK/Android SDK en este entorno. |
| **Pruebas de integración en dispositivo** | No ejecutables sin emulador. |

---

## 8. Supuestos y limitaciones

- **Base de datos:** No se inspeccionó ni modificó la base SQLite del usuario. No hay migraciones destructivas; `amount` permanece `REAL`. Los registros preexistentes con fechas inválidas no se reparan ni ocultan automáticamente; aparecen en la lista completa pero `strftime` los excluye de los totales mensuales.
- **Moneda COP:** Nueva entrada exige pesos enteros. Valores fraccionarios preexistentes se conservan al editar si el usuario no los cambia.
- **Entorno de ejecución:** `tsc --noEmit` y `jest --runInBand` pasan. `expo export` genera el bundle. No hay verificación en emulador o dispositivo.
- **Dependencias:** Se añadieron `jest-expo`, `@types/jest`, `jest`, `expo-font`. No se actualizó el SDK ni sus dependencias transitivas para evitar breaking changes.

---

## 9. Comandos de verificación

```sh
# TypeScript
npm run typecheck   # pasa

# Pruebas unitarias
npm test            # 47 tests, 3 suites, all passing

# Exportación Android (solo bundle, sin emular)
npx expo export --platform android  # genera _expo/static/js/...

# Auditar dependencias (reporte, no arreglar automáticamente)
npm audit --omit=dev --audit-level=moderate  # 29 vulnerabilidades reportadas
```

---

## 10. Cierre

El plan de estabilización (Fases 1‑4) se completó dentro de los límites del entorno disponible. Se mejoró la validación de fechas e importes, los estados de la UI (error vs vacío vs éxito), y se añadió el desglose mensual por categoría. Los ítems pendientes (Fases 5‑6, compilación Android, gestión de categorías, exportación Excel) fueron declarados fuera de scope o pospuestos sin afectar la confiabilidad básica. No se introdujeron cambios irreversibles sobre datos existentes ni se migró la base de datos del usuario.