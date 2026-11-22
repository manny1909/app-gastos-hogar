# ARQUITECTURA.md

## Objetivo de la aplicación

Aplicación móvil Android para el registro y control de gastos del hogar.

La aplicación funcionará completamente offline y permitirá:

* Registrar gastos.
* Editar gastos.
* Eliminar gastos.
* Consultar gastos por mes.
* Consultar histórico de meses anteriores.
* Visualizar totales mensuales.
* Visualizar subtotales por categoría.
* Exportar reportes sencillos en formato Excel.

La aplicación será distribuida mediante APK y no será publicada en tiendas.

## Estado actual

Implementado:

* Registro, edición y eliminación de gastos.
* Validación de fecha civil `AAAA-MM-DD` con calendario real.
* Valores en pesos colombianos enteros en la entrada.
* Portada con el total del mes actual y la lista completa de movimientos.
* Histórico mensual con total por mes y detalle.
* Desglose por categoría en el detalle mensual.
* Persistencia local con Expo SQLite.

Pendiente:

* Gestión de categorías: no hay pantalla para crearlas.
* Exportación a Excel: la pantalla es un placeholder y la decisión se pospuso.
* Ingresos, saldo, ahorro, deuda y presupuestos.

---

## Stack tecnológico

### Framework

* Expo SDK 56
* React Native
* TypeScript

### UI

* React Native Paper

### Navegación

* React Navigation
* Native Stack Navigator

### Persistencia

* Expo SQLite

### Reportes

* SheetJS (xlsx)

### Compartición de archivos

* Expo Sharing

---

## Principios arquitectónicos

La aplicación utilizará una arquitectura orientada a funcionalidades (Feature-Based Architecture).

Objetivos:

* Simplicidad.
* Mantenibilidad.
* Escalabilidad razonable.
* Separación de responsabilidades.
* Evitar sobreingeniería.

No utilizar:

* Redux.
* CQRS.
* Clean Architecture completa.
* Event Bus.
* Inyección de dependencias compleja.
* Microservicios locales.
* Patrones empresariales innecesarios.

---

## Estructura de carpetas

```text
src/
├── app/
│   ├── navigation/
│   ├── providers/
│   └── theme/
│
├── features/
│   └── expenses/
│       ├── screens/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── repositories/
│       ├── types/
│       └── utils/
│
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── constants/
│   └── utils/
│
├── database/
│   ├── migrations/
│   ├── repositories/
│   └── sqlite.ts
│
└── theme/
```

---

## Responsabilidades

### Screens

Responsables de la composición visual de cada pantalla.

No deben contener lógica de persistencia.

### Components

Componentes reutilizables de una funcionalidad.

### Hooks

Lógica de presentación y estado de UI.

### Services

Reglas de negocio simples.

### Repositories

Acceso a SQLite.

### Database

Configuración de SQLite, migraciones y utilidades de base de datos.

---

## Entidades

### Expense

Representa un gasto registrado.

Campos:

```ts
interface Expense {
  id: number;
  date: string;
  description: string;
  amount: number;
  categoryId?: number;
  createdAt: string;
  updatedAt: string;
}
```

`date` se almacena como fecha civil `YYYY-MM-DD`, sin hora ni conversión a UTC. `amount` se guarda en `REAL` por compatibilidad; la entrada nueva exige pesos enteros COP.

### Category

Representa una categoría opcional.

Campos:

```ts
interface Category {
  id: number;
  name: string;
}
```

### MonthlySummary

Representa un resumen mensual.

Campos:

```ts
interface MonthlySummary {
  month: string;
  total: number;
  count: number;
}
```

---

## Base de datos

Motor:

* Expo SQLite

Tablas iniciales:

### expenses

```sql
id INTEGER PRIMARY KEY AUTOINCREMENT
date TEXT NOT NULL
description TEXT NOT NULL
amount REAL NOT NULL
category_id INTEGER NULL
created_at TEXT NOT NULL
updated_at TEXT NOT NULL
```

### categories

```sql
id INTEGER PRIMARY KEY AUTOINCREMENT
name TEXT NOT NULL
```

No crear tablas adicionales hasta que exista un requerimiento real.

La columna `amount` se mantiene como `REAL` por compatibilidad con los datos existentes. La regla de entrada actual exige pesos enteros y no se ejecuta una migración destructiva.

## Regla monetaria

* Moneda: peso colombiano (COP).
* Entrada: pesos enteros, sin decimales.
* Almacenamiento: `REAL` por compatibilidad; no se convierte a `INTEGER`.
* Visualización: no se fuerza el redondeo a cero de fracciones preexistentes.

---

## Navegación

Native Stack Navigator.

Pantallas iniciales:

### ExpensesScreen

Pantalla principal. Muestra el total del mes actual y la lista completa de movimientos.

### ExpenseFormScreen

Crear y editar gastos.

### HistoryScreen

Consultar meses anteriores.

### MonthDetailScreen

Ver los movimientos y el desglose por categoría de un mes.

### ExportScreen

Placeholder. La exportación a Excel está pendiente de decisión.

## Período principal

La portada presenta el total del mes actual y conserva la lista completa de movimientos, incluidos registros anteriores; el histórico mensual también se consulta desde `HistoryScreen` y el detalle desde `MonthDetailScreen`.

---

## Reportes Excel

Estado: pendiente. No implementado en la etapa actual; `ExportScreen` sigue siendo un placeholder.

Los reportes deben generarse en una única hoja.

Columnas:

* Fecha
* Descripción
* Categoría
* Valor

Al final incluir:

* Total del período exportado

---

## Alias

```json
{
  "@app/*": ["src/app/*"],
  "@features/*": ["src/features/*"],
  "@shared/*": ["src/shared/*"],
  "@database/*": ["src/database/*"]
}
```

---

## Estándares de código

### TypeScript

Modo estricto obligatorio.

### Componentes

Preferir componentes funcionales.

### Imports

Utilizar aliases siempre que sea posible.

### Responsabilidades

No acceder a SQLite directamente desde pantallas.

Las pantallas deben interactuar con hooks, servicios o repositorios.

### Commits

Realizar commits por fase funcional completada.

Ejemplos:

* feat: add navigation structure
* feat: add sqlite persistence
* feat: implement expense crud
* feat: add excel export
