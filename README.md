# App Gastos Hogar

Aplicación Android offline para registrar, editar y consultar los gastos del hogar. Usa Expo, React Native, React Native Paper y SQLite local.

## Funciones actuales

- Alta, edición y eliminación de gastos con confirmación.
- La clasificación Personal/Del hogar se deriva de la categoría del gasto. Los gastos históricos conservan su clasificación; los gastos sin clasificación permanecen así. La descripción existente sirve como observación, sin duplicar campos.
- Gestión de ingresos propios y aportes familiares: alta, consulta por mes, edición y eliminación, con categorías de ingreso (Salario, Aporte familiar, Otros ingresos, Otros aportes familiares) gestionadas en la misma tabla de categorías con su origen (propio o familiar) y observación opcional.
- Selección de fecha con calendario nativo (Android) y almacenamiento como fecha civil estricta `AAAA-MM-DD`.
- Valor en pesos colombianos enteros (sin decimales en la entrada).
- Pestaña **Gastos** (ruta interna `Home`) con selección de mes, total, totales por clasificación (personal, del hogar y sin clasificar), desglose por categoría y gastos registrados.
- Histórico combinado de gastos e ingresos en una sola lista cronológica, agrupada por fecha (Hoy, Ayer y fecha en español), con búsqueda por descripción, categoría, tipo, fecha o valor. Cada fila abre el formulario correcto y mantiene **Editar** y **Eliminar** visibles.
- Resumen mensual integrado: ingresos propios, aportes familiares, gastos totales, totales por clasificación y categoría, dos flujos informativos del mes y comparación informativa entre aportes familiares y gasto real del hogar. Incluye los saldos acumulados (ahorro, montos que te deben y montos que debes) y las operaciones especiales del mes de préstamos.
- El resumen distingue visualmente sus dos flujos y explica cuando un resultado es negativo. Los controles principales de registro y resumen incluyen etiquetas o ayudas accesibles y áreas táctiles ampliadas; queda pendiente validar lectura y navegación con TalkBack en Android.
- Gasto real del hogar por categorías aprobadas para comparación: Alimentación, Servicios, Salud y Otros. Solo suma gastos clasificados como Del hogar y cada compra se cuenta una vez, aunque la haya pagado otra persona.
- Gestión de categorías de gasto e ingreso con atributos (naturaleza, clasificación, origen, comportamiento, grupo de comparación y actividad); las categorías de sistema de ingreso y las cuatro categorías especiales de préstamo no se eliminan. En una instalación nueva se crean seis categorías iniciales de gasto.
- Exportación local CSV compatible con Excel de ingresos y gastos, usando las categorías guardadas (categoría, clasificación personal/del hogar y origen del ingreso), mediante el menú nativo para compartir/guardar.
- Ahorro local: movimientos explícitos de aporte/retiro, saldo derivado, correcciones compensatorias y registro del resultado familiar mensual positivo, parcial o total, como captura histórica única por mes. La pantalla se abre desde el resumen, sin añadir una pestaña principal.
- Préstamos realizados y recibidos: cada préstamo crea un único gasto o ingreso vinculado en una sola operación atómica; admite pagos parciales, rechaza excesos, deriva el saldo de los pagos y finaliza al llegar a cero. Se consultan en el listado de préstamos (préstamos que te deben y los que debes) y en el detalle, con pagos de recuperación/devolución, registro de nuevos pagos y eliminación controlada. Las correcciones usan flujos explícitos que conservan la integridad de saldos. Existen categorías especiales de préstamo que no reemplazan el modelo estructurado de préstamos y que se ofrecen en los selectores de los formularios de gastos e ingresos según su flujo (préstamo realizado, devolución, préstamo recibido y recuperación).
- Tema seleccionable (claro, oscuro o el del dispositivo), guardado localmente.
- Persistencia local con Expo SQLite, sin servicios externos.

## Pendiente o fuera de alcance

- La exportación genera CSV, no un libro `.xlsx`; el archivo se puede abrir con Excel.
- En una base existente con categorías, la migración conserva esas categorías y no agrega las seis iniciales.
- La exportación CSV conserva las cinco columnas originales de gastos y agrega el tipo de movimiento y origen; incluye ingresos propios, aportes familiares y gastos clasificados (o sin clasificar). No exporta cálculos de ahorro ni saldos, ni las operaciones de préstamos.
- Ahorro automático, saldo bancario, intereses/cuotas de préstamos, presupuestos, ingresos esperados y reparto porcentual entre personas: no implementados. El CSV no exporta ahorro ni préstamos; solo incluye ingresos y gastos.
- Los flujos mensuales y la comparación entre aportes y gasto del hogar son indicadores informativos: no crean movimientos ni equivalen a dinero ahorrado o disponible.

## Requisitos

- Node.js 20 o superior.
- npm.
- Para ejecutar en Android: Expo Go o un development build.
- Para compilar un APK: JDK y Android SDK configurados.

## Instalación y ejecución

```sh
npm install
npm start
```

Para Android:

```sh
npm run android
```

Scripts de compilación disponibles en `package.json`:

```sh
npm run build:apk
npm run build:apk:cloud
npm run compile:android
```

Estos comandos requieren el toolchain de Android o EAS configurado; no se ejecutaron en esta etapa.

## Verificación

```sh
npm run typecheck
npm test
```

- `typecheck` ejecuta `tsc --noEmit`.
- `test` ejecuta `jest` con el preset `jest-expo`.
- No hay configuración de lint en el proyecto.

Las pruebas cubren lógica pura de fechas, importes, clasificación, exportación CSV, desglose por categoría, formulario de ingresos, totales de ingresos, flujos mensuales, gasto real del hogar, comparación con aportes familiares, movimientos de ahorro, reglas de préstamos, atributos de categorías, mapeo de la migración v10 y el histórico combinado (mezcla, orden, agrupación, búsqueda y formato de movimientos). No se ejecutan pruebas de repositorio contra `expo-sqlite` nativo porque no corre en Node; la ejecución de la migración v10 y los repositorios dentro de la app con `expo-sqlite` nativo, y el flujo visual de Android, requieren emulador o dispositivo.

La app usa Expo SDK 56. La evolución visual y el histórico combinado del issue #35 se verificaron en un emulador Android con un build de depuración (`gradlew assembleDebug`): navegación por las cinco pestañas, alta de gasto e ingreso, histórico combinado, búsqueda, apertura de la edición y eliminación, resumen, tema claro/oscuro y escala de fuente 1.3. No se generó un APK release ni se validó en un dispositivo físico.

Antes de una compilación APK, `npx expo-doctor` debe revisarse: actualmente detecta `android.minSdkVersion` y `android.targetSdkVersion` como campos inválidos del `app.json`, y señala una regresión de memoria de Hermes en Expo SDK 56. El chequeo remoto de metadatos de React Native Directory no pudo completarse por una respuesta del servidor. No se actualizaron SDK ni configuración nativa automáticamente.

## Reglas de datos

- La fecha se guarda como fecha civil `AAAA-MM-DD`, sin hora ni conversión a UTC.
- La columna `amount` se conserva como `REAL` por compatibilidad. La entrada nueva exige pesos enteros; si existieran valores fraccionarios previos, la visualización no los redondea a cero.
- La migración SQLite versión 3 agrega `expenses.classification` como columna nullable. Los gastos existentes quedan sin clasificar; no se asigna una clasificación automáticamente.
- La migración SQLite versión 4 crea la tabla `incomes` (`date`, `description`, `amount`, `category`, `origin`, `observation`, `created_at`, `updated_at`) sin modificar gastos ni categorías existentes.
- La migración SQLite versión 5 crea `savings_movements`, vacía en bases existentes; el saldo parte de cero y se deriva de movimientos con efecto firmado. Los movimientos no actualizan ingresos ni gastos.
- La migración SQLite versión 6 agrega captura de mes, resultado fuente y fórmula para incorporaciones mensuales; una restricción única impide más de una incorporación del mismo mes.
- La migración SQLite versión 7 crea `loans` y `loan_payments` para vínculos estructurados con gastos e ingresos. Las claves foráneas impiden borrar movimientos enlazados; los repositorios rechazan además su edición o eliminación directa para no desincronizar saldos. Los registros históricos no se convierten automáticamente en préstamos.
- La migración SQLite versión 8 agrega una clave de operación única para cada pago de préstamo y la versión 9 agrega la misma protección al alta de préstamos, para evitar duplicaciones al reintentar.
- La migración SQLite versión 10 agrega atributos de categoría (naturaleza, clasificación, origen, comportamiento, grupo de comparación, sistema y actividad), instantáneas en gastos e ingresos, las categorías de ingreso y las cuatro categorías especiales de préstamo. Migra cada par histórico (categoría, origen) sin perder información y vincula los movimientos de préstamo existentes a su categoría especial sin recalcular saldos ni importes. Los gastos históricos sin clasificar permanecen así.
- La clasificación Personal o Del hogar de un gasto se deriva de la categoría del gasto. Los gastos históricos conservan su clasificación como instantánea y los gastos sin clasificar permanecen así y no se reclasifican automáticamente.
- Los ingresos usan montos positivos y fecha civil `AAAA-MM-DD`. Un movimiento pertenece al mes de su fecha. El origen y el comportamiento del ingreso se derivan de su categoría y se guardan como instantánea en cada movimiento; cambiar la categoría solo afecta movimientos nuevos.
- En el resumen, los ingresos propios de origen propio se separan en base y adicionales (comportamiento adicional, por ejemplo la categoría Otros ingresos) para aplicar la fórmula DF-05 sin duplicar montos. Los aportes familiares son los ingresos de origen familiar.
- Los registros preexistentes con una fecha inválida no se reparan ni se eliminan automáticamente. Siguen visibles en la lista completa de la pestaña **Gastos**, pero SQLite `strftime` no puede asociarlos con un mes y por eso no participan en los totales mensuales.

## Estructura

```text
src/
├── app/          Navegación, providers y tema
├── database/     SQLite, migraciones y repositorios
├── features/
│   ├── expenses/ Pantallas, hooks, tipos, componentes y utilidades de gastos
│   ├── history/  Histórico combinado, tipos, búsqueda y agrupación por fecha
│   ├── incomes/  Pantallas, hooks, tipos y utilidades de ingresos
│   ├── savings/  Saldo, movimientos e incorporación mensual de ahorro
│   └── loans/    Modelos y reglas de préstamos
└── shared/       Espacio para componentes y utilidades compartidas
```
