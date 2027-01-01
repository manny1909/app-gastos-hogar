# Maestro Testing - app-gastos-hogar

## Estado de los flujos

- `.maestro/smoke-test.yaml` corresponde a una versión anterior de la app (pantalla de autenticación y testIDs que ya no existen). No se ejecutó ni se actualizó en el issue #35; no debe tomarse como verificación vigente sin revisarlo.
- En esta fase no se ejecutaron flujos Maestro contra emulador o dispositivo.

## TestIDs actuales

### Navegación y listas

- `lbl-titulo` - Título de las listas de gastos e ingresos.
- `history-search` - Búsqueda del histórico combinado de gastos e ingresos.
- `fab-nuevo-gasto` - Acción flotante **Nuevo gasto**.
- `fab-nuevo-ingreso` - Acción flotante **Nuevo ingreso**.
- `btn-editar` - Acción **Editar** visible en las filas de movimientos.
- `btn-eliminar` - Acción **Eliminar** visible en las filas de movimientos.

### Formularios

- `input-fecha`, `date-picker` - Fecha del gasto o ingreso.
- `input-valor`, `input-descripcion`, `input-observacion` - Campos del gasto o ingreso.
- `input-persona` - Persona o entidad en movimientos de préstamo.
- `input-prestamo-devolucion`, `input-prestamo-recuperacion` - Selección de préstamo vinculado.
- `menu-sin-categoria` - Opción sin categoría del formulario de gasto.
- `btn-submit` - Guardar o actualizar el movimiento.

### Otras pantallas

- `input-categoria-nombre` - Nombre en el formulario de categoría.
- `input-ahorro-monto`, `input-ahorro-fecha`, `input-ahorro-descripcion` - Formulario de ahorro.
- `btn-revisar-ahorro`, `btn-revisar-resultado` - Revisión de movimientos de ahorro.
- `input-resultado-monto`, `input-resultado-fecha` - Incorporación del resultado mensual.
- `input-pago-monto`, `input-pago-fecha`, `input-pago-descripcion` - Pago de préstamo.
- `btn-registrar-pago`, `btn-eliminar-prestamo` - Acciones del detalle del préstamo.
