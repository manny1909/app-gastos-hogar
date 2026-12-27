---
name: visual-testing
description: >-
  Ejecuta y verifica pruebas visuales de aplicaciones Expo/React Native en un
  emulador Android, usando capturas nuevas, UI Automation y visión local con
  fallbacks explícitos cuando un modelo remoto no puede leer imágenes.
license: MIT
compatibility: OpenCode en Windows con PowerShell, Node.js, Expo Go, ADB y un emulador Android conectado
---

# Pruebas visuales de la aplicación

Usa esta skill cuando el cambio afecte pantallas, navegación, formularios,
mensajes, tarjetas, estilos, accesibilidad o flujo de uso en Android.

## Objetivo

Verificar el comportamiento visible de la aplicación, no solo que compile:

- pantalla correcta y navegación;
- textos completos y legibles;
- controles visibles, grandes y accionables;
- ausencia de recortes, superposiciones y desbordamientos;
- contraste y jerarquía suficientes;
- estados de carga, vacío, error y confirmación;
- resultado visible después de guardar, editar o eliminar.

## Regla principal sobre imágenes

No asumir que el modelo de trabajo o un subagente puede leer una imagen local.
Antes de delegar una revisión:

1. confirmar que el modelo tiene entrada `image`;
2. confirmar que el proveedor está operativo;
3. probar una sola captura pequeña;
4. si devuelve error o describe otra ventana, detener los reintentos.

La revisión no debe quedar bloqueada por un modelo remoto. Usar este orden:

1. **captura nueva del emulador + lectura directa de la imagen**;
2. **visión local `computer_see`**, con una pregunta visual específica;
3. **UI Automation / `uiautomator dump`** para texto, `testID`, bounds y estados;
4. **OCR recortado** para textos que UIA no exponga;
5. reportar explícitamente cualquier aspecto no verificado.

Los subagentes de solo texto no pueden inspeccionar un PNG por conocer su ruta.
No presentar un informe de visión basado únicamente en nombres de archivos o
en texto obtenido de UIA.

## Preparación

1. Leer `AGENTS.md` y `ARQUITECTURA.md`.
2. Revisar cambios y criterios de aceptación.
3. Confirmar que Metro responde:

   ```powershell
   curl.exe --max-time 8 -s http://127.0.0.1:8081/status
   ```

4. Confirmar el emulador:

   ```powershell
   adb devices
   adb -s emulator-5554 reverse tcp:8081 tcp:8081
   ```

5. Si Metro no está activo, iniciar una sola instancia y guardar sus logs en
   `C:\Users\Usuario\AppData\Local\Temp\opencode`.
6. Abrir Expo Go con `exp://127.0.0.1:8081` y esperar a que Metro indique
   `Android Bundled`.

No iniciar copias repetidas de Metro ni repetir indefinidamente una conexión
ADB que falla. Tras dos intentos fallidos, detenerse y documentar el bloqueo.

## Capturas reproducibles

Capturar siempre el estado actual, no reutilizar una captura de una pantalla
anterior:

```powershell
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
& $adb -s emulator-5554 shell screencap -p /sdcard/visual.png
& $adb -s emulator-5554 pull /sdcard/visual.png `
  "C:\Users\Usuario\AppData\Local\Temp\opencode\visual.png"
```

Nombrar las capturas por estado:

- `visual_income_list.png`
- `visual_income_form_top.png`
- `visual_income_form_bottom.png`
- `visual_income_category_menu.png`
- `visual_summary_top.png`
- `visual_summary_flows.png`
- `visual_summary_household.png`

Capturar la parte superior y la parte inferior de las pantallas con scroll.
Una tarjeta parcialmente visible en una captura inicial no es un defecto por
sí sola: desplazar y verificar que su contenido completo se pueda consultar.

## Interacción segura

Antes de tocar un control:

1. observar la ventana y confirmar el PID;
2. refrescar UIA después de cada navegación, scroll o cambio de foco;
3. preferir controles con nombre único o `testID`;
4. usar coordenadas solo de una observación reciente;
5. verificar el estado visible después de cada acción.

Para controles ambiguos, usar `uiautomator dump` y bounds. No introducir texto
en un formulario hasta confirmar que pertenece a la pantalla esperada. Esto
evita escribir datos de ingresos en el formulario de gastos, un fallo ocurrido
durante esta fase.

No guardar datos reales durante una revisión visual. Para probar persistencia,
usar datos claramente identificables de prueba y eliminarlos al terminar si la
operación de limpieza está autorizada.

## Matriz mínima de revisión

Para cada pantalla afectada registrar:

| Área | Verificación |
|---|---|
| Entrada | título, estado inicial, campos, placeholders y ayuda |
| Acción | botón visible, habilitado y con área táctil suficiente |
| Selección | menú/radio/calendario abre, muestra opciones y conserva selección |
| Persistencia | crear, editar y eliminar reflejan el resultado en la lista |
| Estados | carga, vacío, error y confirmación son comprensibles |
| Scroll | contenido superior e inferior accesibles sin recorte permanente |
| Accesibilidad | texto legible, contraste, etiquetas y controles distinguibles |
| Datos | importes, fechas y totales visibles coinciden con el caso de prueba |

## Casos para este proyecto

Para ingresos:

1. abrir `Ingresos`;
2. verificar mes, total, cantidad y desglose propio/familiar;
3. abrir `Nuevo ingreso`;
4. revisar fecha, descripción, valor, origen, categoría y observación;
5. abrir el menú y verificar `Salario`, `Aporte familiar` y `Otros ingresos`;
6. guardar un caso propio y comprobar la lista;
7. editar el valor y comprobar el total;
8. abrir eliminar, comprobar el diálogo y confirmar;
9. repetir la creación de un aporte familiar si se necesita verificar el
   segundo flujo.

Para Resumen:

1. revisar gastos e ingresos del mes;
2. comprobar ambos flujos de DF-05;
3. desplazar y verificar completa la tarjeta de gasto real del hogar;
4. verificar categorías `Alimentación`, `Servicios`, `Salud` y `Otros`;
5. verificar la comparación de aportes familiares contra gasto del hogar;
6. confirmar que el texto advierte que son indicadores informativos y no
   ahorro, deuda ni dinero disponible automático.

## Informe obligatorio

Separar claramente:

- **verificado visualmente** mediante captura/visión local;
- **verificado funcionalmente** mediante UIA y texto;
- **verificado automáticamente** mediante TypeScript/Jest;
- **no verificado** por limitación de emulador, proveedor o modelo.

No afirmar que una captura fue revisada por un modelo remoto si el proveedor
devolvió error. No afirmar que Android funciona si solo se ejecutaron pruebas
en Node. Incluir nombres de las capturas, pantalla, caso usado y cualquier
defecto encontrado con severidad.
