# App Gastos Hogar

Aplicación Android offline para registrar, editar y consultar los gastos del hogar. Usa Expo, React Native, React Native Paper y SQLite local.

## Funciones actuales

- Alta, edición y eliminación de gastos con confirmación.
- Clasificación independiente de la categoría: Personal o Del hogar. Los gastos históricos sin clasificación permanecen así hasta que la persona los clasifique. La descripción existente sirve como observación, sin duplicar campos.
- Selección de fecha con calendario nativo (Android) y almacenamiento como fecha civil estricta `AAAA-MM-DD`.
- Valor en pesos colombianos enteros (sin decimales en la entrada).
- Inicio con selección de mes, total, totales por clasificación (personal, del hogar y sin clasificar), desglose por categoría y gastos registrados.
- Histórico de gastos agrupado por fecha, con búsqueda por descripción, categoría, clasificación, fecha o valor.
- Resumen mensual y detalle de gastos por clasificación y categoría.
- Gestión de categorías con seis categorías iniciales en una instalación nueva.
- Exportación local CSV compatible con Excel, incluyendo categoría y clasificación, mediante el menú nativo para compartir/guardar.
- Tema seleccionable (claro, oscuro o el del dispositivo), guardado localmente.
- Persistencia local con Expo SQLite, sin servicios externos.

## Pendiente o fuera de alcance

- La exportación genera CSV, no un libro `.xlsx`; el archivo se puede abrir con Excel.
- En una base existente con categorías, la migración conserva esas categorías y no agrega las seis iniciales.
- Ingresos, saldo disponible, ahorro, deuda, presupuestos y comparaciones entre meses: no implementados.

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

Las pruebas cubren lógica pura de fechas, importes, clasificación, exportación CSV y desglose por categoría. No se ejecutan pruebas de repositorio contra `expo-sqlite` nativo porque no corre en Node; la compatibilidad de migraciones se comprueba con una base SQLite de prueba y el flujo visual de Android requiere emulador o dispositivo.

La app usa Expo SDK 56. La validación visual se realizó con Expo Go en un emulador Android; no se generó un APK.

Antes de una compilación APK, `npx expo-doctor` debe revisarse: actualmente detecta `android.minSdkVersion` y `android.targetSdkVersion` como campos inválidos del `app.json`, y señala una regresión de memoria de Hermes en Expo SDK 56. El chequeo remoto de metadatos de React Native Directory no pudo completarse por una respuesta del servidor. No se actualizaron SDK ni configuración nativa automáticamente.

## Reglas de datos

- La fecha se guarda como fecha civil `AAAA-MM-DD`, sin hora ni conversión a UTC.
- La columna `amount` se conserva como `REAL` por compatibilidad. La entrada nueva exige pesos enteros; si existieran valores fraccionarios previos, la visualización no los redondea a cero.
- La migración SQLite versión 3 agrega `expenses.classification` como columna nullable. Los gastos existentes quedan sin clasificar; no se asigna una clasificación automáticamente.
- Los gastos nuevos requieren la clasificación Personal o Del hogar. Al editar un gasto histórico sin clasificación, se conserva sin clasificar si la persona no elige una opción.
- Los registros preexistentes con una fecha inválida no se reparan ni se eliminan automáticamente. Siguen visibles en la lista completa de la portada, pero SQLite `strftime` no puede asociarlos con un mes y por eso no participan en los totales mensuales.

## Estructura

```text
src/
├── app/          Navegación, providers y tema
├── database/     SQLite, migraciones y repositorios
├── features/
│   └── expenses/ Pantallas, hooks, tipos y utilidades de gastos
└── shared/       Espacio para componentes y utilidades compartidas
```
