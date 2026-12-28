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

### Orden obligatorio de preparación

1. **Verificar si el emulador Android ya está encendido y disponible**:
   ```powershell
   adb devices
   ```
   - Si el emulador aparece en la lista, continuar al paso 2.
   - Si no aparece, iniciar el emulador y esperar a que termine de arrancar.

2. **Iniciar el emulador si no está encendido**:
   ```powershell
   # Iniciar emulador (ajustar según la configuración del proyecto)
   emulator -avd <nombre_avd>
   ```
   - Esperar hasta que el emulador esté completamente operativo.
   - Verificar el estado en `adb devices`.

3. **Confirmar que ADB reconoce el emulador y Android terminó de arrancar**:
   ```powershell
   adb devices
   adb shell getprop sys.boot_completed
   ```
   - Confirmar que el dispositivo aparece en la lista.
   - Confirmar que `sys.boot_completed` es `1`.

4. **Verificar el estado de Metro/Expo**:
   ```powershell
   curl.exe --max-time 8 -s http://127.0.0.1:8081/status
   ```
   - Si Metro está activo, continuar al paso 5.
   - Si no está activo, iniciar Metro (ver paso 5).

5. **Iniciar Metro/Expo en modo normal** (por defecto):
   ```powershell
   npx expo start --clear
   ```
   - Mantener una única instancia de Metro.
   - Guardar los logs en `C:\Users\Usuario\AppData\Local\Temp\opencode`.
   - Esperar a que indique `Android Bundled` o `Ready`.

   **Opcional - Modo Dev Client** (excepción explícita):
   ```powershell
   npx expo start --dev-client --clear
   ```
   - Usar únicamente cuando la tarea o el usuario indiquen explícitamente que las pruebas deben realizarse con Dev Client.

6. **Configurar la conexión entre el emulador y Metro**:
   ```powershell
   adb -s <emulator_id> reverse tcp:8081 tcp:8081
   adb -s <emulator_id> forward tcp:8081 tcp:8081
   ```
   - Verificar la conexión con:
     ```powershell
     adb -s <emulator_id> shell curl -s http://127.0.0.1:8081/status
     ```

7. **Abrir la aplicación en el emulador**:
   - Usar el navegador del emulador para abrir `exp://127.0.0.1:8081`.
   - O usar la aplicación Expo Go si está instalada.
   - Esperar a que la aplicación esté completamente cargada.

8. **Comenzar las pruebas visuales**.

### Reglas sobre Metro y Dev Client

- Por defecto, utilizar Expo en modo normal mediante `npx expo start`.
- No utilizar `npx expo start --dev-client` salvo que la tarea o el usuario indiquen explícitamente que las pruebas deben realizarse con Dev Client.
- No asumir que se necesita Dev Client.
- Mantener una única instancia de Metro y evitar procesos duplicados.
- Conservar el registro de logs y las verificaciones necesarias para diagnosticar fallos.

## Capturas reproducibles

Capturar siempre el estado actual, no reutilizar una captura de una pantalla
anterior:

```powershell
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
& $adb -s <emulator_id> shell screencap -p /sdcard/visual.png
& $adb -s <emulator_id> pull /sdcard/visual.png `
  "C:\Users\Usuario\AppData\Local\Temp\opencode\visual.png"
```

Nombrar las capturas por estado y funcionalidad:

- `visual_<pantalla>_<estado>.png`
- Ejemplos: `visual_lista_elementos.png`, `visual_formulario_campos.png`, `visual_componente_estado.png`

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
evita escribir datos en formularios no deseados.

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
| Datos | valores visibles coinciden con el caso de prueba |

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
