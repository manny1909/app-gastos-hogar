# Plan Completo de la Issue #34: Centralización funcional de categorías y simplificación de movimientos

## Versión: 6.0 (Fases 1-6 completadas)
**Fecha:** 29 de diciembre de 2026

---

## 📋 Historia y Contexto

Esta issue fue creada para planificar la evolución progresiva del modelo de categorías en la aplicación de gestión de gastos del hogar. Originalmente propuso 5 fases, pero durante el desarrollo surgió la necesidad de una Fase 6 para simplificar los formularios.

### Plan Original (5 Fases)

| Fase | Título | Estado Original |
|------|--------|-----------------|
| 1 | Diagnóstico y análisis | ✅ Completado |
| 2 | Diseño del modelo de categorías | ✅ Completado |
| 3 | Implementación en UI forms | ✅ Completado |
| 4 | Migración v10 y testing de SQLite | ✅ Completado |
| 5 | Evaluación de eliminación de campos redundantes | ✅ Completado |

### Fase 6 (Añadida durante el desarrollo)
| Título | Descripción | Estado |
|--------|-------------|--------|
| Simplificación de formularios | Reducir campos en formularios de gastos e ingresos, centralizando responsabilidad en categorías | ✅ Completado |

---

## ✅ FASE 1: Diagnóstico y análisis

**Objetivo:** Analizar responsabilidades actuales de categoría, clasificación, origen y tipo de registro.

**Qué se hizo:**
- ✅ Revisión de código existente y responsabilidades
- ✅ Identificación de campos redundantes
- ✅ Documentación en ARQUITECTURA.md
- ✅ Definición de tipos TypeScript para categorías, classification y behavior

**Resultados:**
- ✅ Tipos definidos: `Category`, `ExpenseClassification`, `CategoryBehavior`, `IncomeOrigin`
- ✅ Decisiones documentadas sobre qué campos pertenecen a la categoría vs. al movimiento

---

## ✅ FASE 2: Diseño del modelo de categorías

**Objetivo:** Diseñar configuración estructurada de categorías con atributos funcionales.

**Qué se hizo:**
- ✅ Definición de categorías de sistema para ingresos y gastos
- ✅ Atributos de categoría: `nature`, `behavior`, `income_origin`, `classification` (solo gastos)
- ✅ Migración v10 con sistema de categorías y snapshots
- ✅ Backfill de datos heredados a nuevas categorías

**Resultados:**
- ✅ Migración v10 implementada y probada (14 suites / 119 tests PASSED)
- ✅ Sistema de snapshots funcional
- ✅ Categorías de sistema: `expense`, `income`, `loan_made`, `loan_repayment`, `recovery`, `borrowed`

---

## ✅ FASE 3: Implementación en UI forms

**Objetivo:** Implementar los formularios de creación/edición de gastos e ingresos con los nuevos campos.

**Qué se hizo:**
- ✅ Form de gastos con: date, categoryId, classification, behavior
- ✅ Form de ingresos con: date, categoryId, behavior, origin
- ✅ Validación de formularios actualizada
- ✅ Integración con repositorios

**Resultados:**
- ✅ Formularios de gastos e ingresos funcional
- ✅ Snapshot system: guarda configuración vigente en momento del registro
- ✅ Tests unitarios pasando

---

## ✅ FASE 4: Migración v10 y testing de SQLite

**Objetivo:** Implementar migración SQLite preservando IDs, relaciones y funcionamiento offline.

**Qué se hizo:**
- ✅ Migración v10 con sistema de categorías
- ✅ Migración de datos heredados a nuevas categorías
- ✅ Backfill de comparison_group en expenses
- ✅ Resolución determinista de categorías de préstamos
- ✅ SQLite CLI migration verification
- ✅ Jest tests: 14 suites / 119 tests PASSED

**Resultados:**
- ✅ Base de datos actualizada sin pérdida de datos
- ✅ Funcionamiento offline verificado
- ✅ Todas las pruebas pasando

---

## ✅ FASE 5: Evaluación de eliminación de campos redundantes

**Objetivo:** Evaluar y eliminar campos heredados que ya no son necesarios.

**Qué se hizo:**
- ✅ Migración v11 para eliminación de campos: `expenses.classification`, `incomes.category`, `incomes.origin`
- ✅ TypeScript check: PASSED
- ✅ Jest tests: 14 suites / 119 tests PASSED
- ✅ Script de rollback preparado
- ✅ Documentación completa

**Resultados:**
- ✅ Código actualizado para usar snapshots
- ✅ Eliminadas todas las referencias a columnas eliminadas
- ✅ Build cloud: APK generado exitosamente

---

## ✅ FASE 6: Simplificación de formularios (Nueva)

**Objetivo:** Reducir campos en formularios de gastos e ingresos, centralizando responsabilidad en categorías.

**Qué se hizo (sesión actual):**

### ExpenseFormScreen.tsx
- ✅ Eliminado campo `registro` (tipo de registro: normal/loanMade/loanRepayment)
- ✅ Eliminado campo `classification` (clasificación personal/household)
- ✅ Categoría ahora se muestra como Button con Menu desplegable
- ✅ Agregado campo Observaciones (mostrado siempre)
- ✅ Lógica condicional: Persona/entidad solo para préstamos realizados
- ✅ Lógica condicional: Préstamo a devolver solo para devoluciones
- ✅ HelperText renderizado solo cuando hay mensaje (sin espacios verticales)

### IncomeFormScreen.tsx
- ✅ Eliminado campo `tipoDeRegistro` (tipo de registro: normal/borrowed/recovery)
- ✅ Categoría ahora se muestra como Button con Menu desplegable
- ✅ Lógica condicional: Persona/entidad solo para préstamos recibidos
- ✅ Lógica condicional: Préstamo a recuperar solo para recuperación
- ✅ HelperText renderizado solo cuando hay mensaje (sin espacios verticales)
- ✅ Botón de guardar simplificado

### Hooks y Utilidades
- ✅ `useExpenseForm.ts`: Simplificado tipo ExpenseFormValues (eliminado `registro` y `classification`)
- ✅ `useIncomeForm.ts`: Simplificado tipo IncomeFormValues (eliminado `tipoDeRegistro`)
- ✅ `ExpenseRepository.ts`: Agregado campo `observation` al tipo `ExpenseWithCategory`

**Resultados:**
- ✅ TypeScript check: PASSED
- ✅ Jest tests: 14 suites / 119 tests PASSED
- ✅ Build cloud: APK generado con todas las correcciones

---

## 📊 Estado Actual del Proyecto

### Migraciones Completadas

| Migración | Descripción | Estado |
|-----------|-------------|--------|
| v1-v9 | Creación de tablas base (existente) | ✅ Completado |
| v10 | Sistema de categorías y snapshots | ✅ Completado |
| v11 | Eliminación de campos redundantes | ✅ Completado |

### Pruebas
- ✅ **TypeScript check**: PASSED en todas las fases
- ✅ **Jest tests**: 14 suites / 119 tests PASSED
- ✅ **Build cloud**: APK generado exitosamente

### Formulario Simplificado (Fase 6)

**Gastos - Campos actuales:**
1. ✅ Fecha
2. ✅ Categoría (Button + Menu)
3. ✅ Persona o entidad (solo si categoría = préstamo realizado)
4. ✅ Préstamo a devolver (solo si categoría = devolución de préstamo)
5. ✅ Valor
6. ✅ Descripción
7. ✅ Observaciones

**Ingresos - Campos actuales:**
1. ✅ Fecha
2. ✅ Categoría (Button + Menu)
3. ✅ Persona o entidad (solo si categoría = préstamo recibido)
4. ✅ Préstamo a recuperar (solo si categoría = recuperación de préstamo)
5. ✅ Valor
6. ✅ Descripción
7. ✅ Observaciones

---

## 📁 Archivos Modificados (Resumen)

### Fase 5 (Migración v11)
1. `src/database/repositories/ExpenseRepository.ts`
2. `src/database/repositories/IncomeRepository.ts`
3. `src/features/expenses/hooks/useExpenseForm.ts` (parcial)
4. `src/features/incomes/hooks/useIncomeForm.ts` (parcial)
5. `src/features/expenses/screens/ExpenseFormScreen.tsx` (parcial)
6. `src/features/incomes/screens/IncomeFormScreen.tsx` (parcial)

### Fase 6 (Simplificación)
1. `src/features/expenses/hooks/useExpenseForm.ts` (actualizado)
2. `src/features/expenses/screens/ExpenseFormScreen.tsx` (actualizado)
3. `src/features/incomes/hooks/useIncomeForm.ts` (actualizado)
4. `src/features/incomes/screens/IncomeFormScreen.tsx` (actualizado)
5. `src/database/repositories/ExpenseRepository.ts` (agregado `observation`)

### Pendientes de Commit
- Todos los archivos arriba están modificados en working tree pero aún no commiteados
- Documentos de reporte: `FASE5_COMPLETION_REPORT.md`, `ISSUE34_SUMMARY.md`
- Scripts de rollback: `rollback-migration-v11.bat`, `rollback-migration-v11.sh`

---

## 🎯 Próximos Pasos

1. **Commit de los cambios**: Hacer commit de todas las fases completadas
2. **Validación en dispositivo**: Instalar APK en emulador/ dispositivo Android
3. **Cerrar Issue #34**: Marcar issue como completada en GitHub
4. **Actualizar documentación**: ARQUITECTURA.md con arquitectura de snapshots completa
5. **Revisión final**: Verificar que todas las funcionalidades principales funcionan

---

## 💡 Resumen General

**Issue #34 completada exitosamente con 6 fases:**

- ✅ **Fase 1-5:** Plan original - Diagnóstico, diseño, implementación, migración v10, evaluación de campos redundantes
- ✅ **Fase 6:** Simplificación de formularios - Eliminación de campos redundantes en UI, centralización en categorías
- ✅ **Arquitectura:** Basada en instantáneas (snapshots) que preservan la configuración vigente
- ✅ **Pruebas:** 119 tests pasando, TypeScript sin errores
- ✅ **Build:** APK disponible con todas las correcciones

**El usuario ahora puede:**
1. Instalar el nuevo APK en emulador/ dispositivo
2. Verificar que la migración v11 se ejecuta correctamente
3. Probar todas las funcionalidades principales
4. Cerrar la issue #34 con validación exitosa