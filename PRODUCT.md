# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users

Personas de 25 a 70 años con distintos niveles de experiencia tecnológica que registran gastos del hogar desde un teléfono Android. El rango y la prioridad de accesibilidad provienen de `AGENTS.md`.

## Product Purpose

Aplicación para registrar, editar, eliminar y consultar gastos del hogar en pesos colombianos. El resultado esperado es que la persona pueda capturar un gasto con pocos pasos y entender sus gastos por mes y categoría.

## Operating Context

Uso en teléfono Android, con persistencia local SQLite y sin requerir conexión a Internet. La fecha de cada gasto se maneja como fecha civil `AAAA-MM-DD`.

## Capabilities and Constraints

- Las capacidades confirmadas actualmente son registro, edición, eliminación y consulta mensual de gastos e ingresos; clasificación Personal/Del hogar derivada de la categoría y guardada como instantánea en cada movimiento; ingresos propios y aportes familiares derivados de la categoría de ingreso; totales mensuales por clasificación; histórico mensual; detalle de mes; desglose por categoría; resumen mensual integrado con flujos informativos; gasto real del hogar por categorías aprobadas (Alimentación, Servicios, Salud y Otros); y comparación informativa entre aportes familiares y gasto real del hogar; el módulo de ahorro con movimientos manuales de aporte/retiro y incorporación única del resultado familiar mensual; y el módulo de préstamos con préstamos realizados/recibidos, pagos parciales, listado, detalle y saldos acumulados en el resumen; las categorías de préstamo son especiales y no reemplazan el modelo estructurado de préstamos.
- La clasificación de los gastos se deriva de la categoría del gasto. Los registros históricos conservan su clasificación y los registros sin clasificar permanecen así; no se les asigna una clasificación durante la migración. La descripción existente sirve como observación, sin duplicar campos.
- Los gastos del hogar se contabilizan aunque los haya pagado otra persona, sin modelar pagador ni dinero administrado por terceros. Una compra se cuenta una sola vez.
- Los flujos mensuales y la comparación entre aportes y gasto del hogar son informativos: no crean movimientos, no trasladan sobrantes entre meses y no representan ahorro ni dinero disponible automático.
- El producto debe conservar operación offline y compatibilidad con bases SQLite existentes.
- La propuesta visual de `design/Propuesta Verde Natural_ App de Gastos Hogar.png` fue confirmada por el usuario como referencia del resultado objetivo.
- La gestión de categorías y categorías iniciales forma parte del alcance solicitado. Las reglas de edición o eliminación de categorías usadas deben proteger los gastos existentes.
- La exportación genera un archivo CSV local compatible con Excel y abre el selector nativo para guardarlo o compartirlo; no genera un libro `.xlsx`. Incluye ingresos propios, aportes familiares y gastos con su categoría y clasificación, sin cálculos de ahorro o saldos, ni las operaciones de préstamos.

## Evidence on Hand

- Referencia visual local: `design/Propuesta Verde Natural_ App de Gastos Hogar.png`.
- Código funcional y repositorios SQLite del proyecto.
- No hay datos externos ni afirmaciones comerciales que deban incorporarse.

## Product Principles

- Registrar y consultar gastos con pocos pasos.
- Mantener los datos privados en el dispositivo y disponibles sin conexión.
- Usar lenguaje cotidiano, controles reconocibles y estados comprensibles.
- Preservar datos existentes al actualizar la aplicación.

## Accessibility & Inclusion

Priorizar legibilidad, contraste, áreas táctiles amplias, etiquetas accesibles y formularios simples para personas de 25 a 70 años con distintos niveles de experiencia tecnológica, según `AGENTS.md`.
