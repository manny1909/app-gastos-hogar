# Propuesta funcional: módulo futuro de ahorro

**Estado:** propuesta para revisión; no aprobada para implementación
**Alcance:** análisis funcional y técnico. No define ni introduce cambios de código o SQLite.

## 1. Objetivo y límites

Permitir consultar un saldo de ahorro acumulado independiente de los ingresos, gastos y flujos informativos del resumen mensual. El saldo solo cambiaría por acciones explícitas: incorporar un resultado mensual aprobado o registrar un movimiento manual.

El ahorro no debe confundirse con dinero disponible, sobrantes familiares ni con los indicadores actuales del resumen. No se propone ahorro automático, metas, intereses, cuentas bancarias, sincronización ni movimientos derivados de editar ingresos o gastos.

## 2. Reglas propuestas

| ID | Regla propuesta |
|---|---|
| AH-01 | El saldo acumulado de ahorro es un registro independiente. No se recalcula como saldo de ingresos menos gastos ni se mezcla con los flujos mensuales existentes. |
| AH-02 | Incorporar un resultado mensual requiere una acción explícita del usuario. Ver un resultado en el resumen no lo incorpora por sí solo. |
| AH-03 | Cada incorporación debe conservar el mes de origen, el importe incorporado y la fecha efectiva de incorporación. El mes de origen indica qué resultado se utilizó; la fecha indica cuándo se agregó al ahorro. |
| AH-04 | La incorporación al ahorro no crea ni modifica un ingreso o gasto. Es una transferencia informativa al saldo de ahorro y no debe volver a afectar los totales del resumen mensual. |
| AH-05 | Un movimiento manual debe tener tipo (entrada o retiro), monto positivo, fecha efectiva y descripción obligatoria. La entrada aumenta y el retiro disminuye el saldo; no modifica ingresos ni gastos. |
| AH-06 | El saldo se obtiene de la suma de incorporaciones y movimientos manuales, aplicando el signo según el tipo; no debe persistirse como un valor editado independiente que pueda contradecir el historial. |
| AH-07 | Toda acción que cambie el saldo debe poder identificarse y evitar repetirse accidentalmente. Las correcciones deben conservar una ruta auditable (por ejemplo, editar/eliminar con confirmación o registrar un movimiento compensatorio); la estrategia exacta requiere aprobación. |
| AH-08 | El módulo debe funcionar offline, usar COP y fecha civil `AAAA-MM-DD`, y conservar el comportamiento de los gastos, ingresos y flujos actuales. |

## 3. Incorporación del resultado mensual

Actualmente `SummaryScreen` presenta dos cálculos informativos de `calculateMonthlyFlows`:

1. `ownResult`: ingresos propios base − gastos totales + ingresos adicionales.
2. `familyResult`: `ownResult` + aportes familiares recibidos.

Ambos resultados se calculan al consultar los movimientos; hoy no existe un resultado mensual persistido. Por tanto, incorporar un resultado al ahorro debería registrar el valor aceptado como una operación propia del módulo, en vez de asumir que el saldo actual se puede derivar de la pantalla.

Hay una diferencia relevante entre la etiqueta visible “Resultado anterior + aportes familiares recibidos” y el cálculo actual: `calculateMonthlyFlows` devuelve `familyResult = ownResult + familyContribution` del mes consultado; no carga el resultado del mes calendario anterior. La propuesta no debe tratar ese indicador como saldo acumulado ni como un arrastre histórico hasta que se resuelva si la etiqueta o la fórmula expresa la regla deseada.

Flujo sugerido, sujeto a aprobación:

1. El usuario elige el mes y revisa el resultado mensual disponible.
2. La aplicación muestra claramente la fórmula y el importe, y solicita confirmación antes de incorporarlo.
3. Se registra el mes de origen, importe y fecha de incorporación (por defecto, la fecha actual; permitir cambiarla requiere decisión).
4. Se refleja una sola vez en el saldo acumulado y se conserva visible en el historial de ahorro.

No se debe inferir que ambos resultados se suman: `familyResult` ya incluye `ownResult`. Si se permitiera incorporar ambos, se duplicaría el componente propio. La decisión recomendada para revisión es elegir **un único resultado/fórmula por mes** y bloquear una segunda incorporación del mismo mes y tipo de resultado. Sigue pendiente confirmar si ese único valor será `ownResult`, `familyResult` u otra fórmula, y si se admitirán resultados negativos o solo positivos.

## 4. Movimientos manuales

Se propone que el usuario pueda registrar:

- **Aporte manual:** entrada de dinero al ahorro.
- **Retiro manual:** salida de dinero del ahorro.

Cada movimiento requiere monto, fecha y una descripción breve (por ejemplo, “Aporte en efectivo” o “Retiro para reparación”). La descripción explica el movimiento, pero no reemplaza el tipo ni determina el signo. La interfaz debe pedir confirmación antes de guardar y mostrar el impacto resultante en el saldo.

Queda por definir si un retiro puede dejar saldo negativo, si se permiten editar/eliminar movimientos ya guardados, límites de longitud de la descripción y si la fecha puede ser anterior o posterior a la actual. Un retiro manual no debe convertirse además en un gasto: si la persona quiere registrar el gasto de destino, ambas operaciones necesitan una relación o advertencia acordada para no duplicar el impacto financiero en reportes futuros.

## 5. Prevención de duplicaciones y consistencia

- Identificar una incorporación mensual mediante una clave funcional única acordada (como mínimo, mes de origen + clase de resultado); una repetición de toque o reintento no debe producir dos incorporaciones.
- Confirmar el resultado y la incorporación en una sola operación lógica; si falla, no dejar una fila parcial ni actualizar el saldo de forma independiente.
- Mostrar si el resultado del mes ya fue incorporado y ofrecer una acción explícita de revisión, sin volver a sumarlo automáticamente.
- No crear movimientos de ahorro como efecto secundario de crear, editar o eliminar gastos/ingresos ni al recalcular el resumen.
- Definir qué sucede si los ingresos o gastos de un mes cambian después de incorporar su resultado: mantener la incorporación original como captura histórica, pedir una nueva confirmación para corregirla, o recalcular con ajustes trazables. No actualizarla silenciosamente.
- Evitar que `familyResult` y `ownResult` para el mismo mes se incorporen juntos, dado que el primero incluye el segundo.

## 6. Dependencias arquitectónicas y compatibilidad

- Mantener el módulo futuro bajo una feature propia y separar interfaz, reglas de negocio y persistencia, conforme a `ARQUITECTURA.md`. No acceder a SQLite desde pantallas.
- Reutilizar los cálculos de ingresos y gastos solo como fuente del resultado que el usuario revisa. La lógica de ahorro debe permanecer separada de `calculateMonthlyFlows` y de las entidades actuales de gasto/ingreso.
- Reutilizar validación de fecha civil y formato de moneda existentes donde resulte adecuado; confirmar la política de montos enteros COP para el nuevo módulo.
- La persistencia actual no tiene entidades de ahorro ni vínculos para marcar un resultado mensual como incorporado. Una implementación futura requeriría un diseño de almacenamiento versionado y pruebas de migración; no se especifica esquema en esta propuesta.
- La actualización debe conservar todas las bases SQLite existentes sin reclasificar, reescribir o eliminar gastos e ingresos. Una instalación existente empezaría con saldo de ahorro cero y sin movimientos de ahorro históricos, salvo que posteriormente se apruebe un mecanismo de importación.
- Mantener compatibilidad offline y no introducir servicios externos ni dependencias nuevas sin necesidad demostrada.

## 7. Decisiones pendientes de aprobación

1. ¿Cuál resultado se puede incorporar: `ownResult`, `familyResult`, ambos bajo elección excluyente, u otra fórmula? ¿Debe aclararse/corregirse la noción de “resultado anterior” del segundo flujo antes de vincularlo al ahorro?
2. ¿Se aceptan importes negativos? Si sí, ¿disminuyen el saldo o se rechazan?
3. ¿La fecha de incorporación es siempre la fecha actual o puede editarse? ¿Qué zona/política se aplica a fecha civil?
4. ¿La prevención de duplicado es una incorporación por mes total o una por mes y tipo de resultado? ¿Se puede revertir y volver a incorporar?
5. Si cambian los movimientos fuente después de incorporar el resultado, ¿se mantiene una captura histórica o se permite corregirla mediante ajuste trazable?
6. ¿Se permite retirar más que el saldo disponible?
7. ¿Los movimientos manuales se pueden editar/eliminar? ¿Se prefiere corrección mediante movimiento compensatorio para preservar el historial?
8. ¿Cómo relacionar un retiro con un gasto ya registrado, si se necesita evitar que ambos se interpreten como salidas independientes en reportes futuros?
9. ¿Se necesita saldo inicial/importación histórica, o se empieza desde cero en toda instalación?
10. ¿Qué pantalla, navegación y nivel de detalle del historial se requieren?

## 8. Criterios para una futura implementación

- El saldo y el historial distinguen claramente incorporación mensual, aporte manual y retiro manual.
- Cada incorporación presenta mes de origen, fórmula/resultado utilizado, importe y fecha de incorporación.
- Repetir una confirmación, reintentar tras un error o volver al mes no duplica saldo.
- Un cambio posterior de datos fuente no altera el ahorro sin una acción explícita.
- Los movimientos manuales exigen descripción y fecha válidas, y su efecto se aplica exactamente una vez.
- Los totales existentes de ingresos y gastos permanecen sin cambios al usar el módulo.
- Una base existente conserva todos sus datos y puede abrirse tras la actualización; el saldo nuevo parte de la regla inicial aprobada.
- Pruebas cubren unicidad, fallos/reintentos, cálculo de saldo, fechas, cambios en fuentes y migración desde una base existente.

Esta propuesta no autoriza la implementación. Las decisiones anteriores deben aprobarse antes de diseñar almacenamiento, migraciones, navegación o interfaz.
