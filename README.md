# App Gastos Hogar

Aplicación Android offline para registrar, editar y consultar los gastos del hogar. Usa Expo, React Native, React Native Paper y SQLite local.

## Funciones actuales

- Alta, edición y eliminación de gastos con confirmación.
- Fecha civil estricta en formato `AAAA-MM-DD`, con validación de calendario real.
- Valor en pesos colombianos enteros (sin decimales en la entrada).
- Portada con el total del mes actual y la lista completa de movimientos.
- Histórico mensual ordenado, con total por mes y detalle de cada mes.
- Desglose por categoría dentro del detalle mensual, incluyendo “Sin categoría”.
- Persistencia local con Expo SQLite, sin servicios externos.

## Pendiente o fuera de alcance

- Exportación a Excel: la pantalla continúa como placeholder; la decisión se pospuso.
- Gestión de categorías: no existe una pantalla para crearlas; los gastos nuevos se guardan como “Sin categoría” salvo que existan categorías en la base.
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

Las pruebas cubren lógica pura de fechas, importes y desglose por categoría. No se ejecutan pruebas de repositorio contra SQLite nativo porque `expo-sqlite` no corre en Node; la verificación de consultas y del flujo Android es manual y requiere emulador o dispositivo.

En esta etapa, `npx expo-doctor` reporta tres condiciones preexistentes pendientes: `app.json` contiene `android.minSdkVersion` y `android.targetSdkVersion`, que el esquema de SDK 56 rechaza; Expo 56.0.8, Expo SQLite 56.0.4 y React Native Screens 4.25.2 no coinciden con las versiones de parche/minor recomendadas por SDK 56; y Expo Doctor señala una regresión de memoria de Hermes en esta combinación de SDK 56. No se actualizaron el SDK ni la configuración nativa como parte de este plan. No fue posible compilar o ejecutar en un dispositivo porque este entorno no tiene JDK ni Android SDK.

## Reglas de datos

- La fecha se guarda como fecha civil `AAAA-MM-DD`, sin hora ni conversión a UTC.
- La columna `amount` se conserva como `REAL` por compatibilidad. La entrada nueva exige pesos enteros; si existieran valores fraccionarios previos, la visualización no los redondea a cero.
- No se recrea, resetea ni migra la base de datos local en esta etapa.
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
