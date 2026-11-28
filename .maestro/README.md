# Maestro Testing - app-gastos-hogar

## TestIDs inventariados (para usar con Maestro E2E)

### Pantallas principales:
- screen-principal - Pantalla principal de la app
- lbl-titulo - Texto título de las pantallas
- btn-registrar-gasto - Botón para agregar nuevo gasto
- input-monto - Input para el monto del gasto
- btn-submit - Botón de guardar/actualizar
- txt-monto - Texto que muestra el monto registrado
- tab-home - Tab de inicio/home
- auth-loaded - Marker de estado de auth (cuando el usuario ya está logueado)

### Screens específicas:
- ExpenseFormScreen: Formulario de crear/editar gasto
- ExpensesScreen: Lista de gastos
- HistoryScreen: Historial de gastos
- MonthDetailScreen: Detalle de mes
- ExportScreen: Exportar datos

## Flows disponibles
- smoke-test.yaml: Test de navegación básica (login → home → registrar gasto → ver historial)
- auth-flow.yaml: Flujo de autenticación y manejo de estados

## Tags
- ci: Ejecutar en CI
- smoke: Test rápido de humo
- wip: Work-in-progress (excluir con --exclude-tags wip)