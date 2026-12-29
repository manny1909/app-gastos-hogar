# Requerimientos funcionales

**Proyecto:** app-gastos-hogar  
**Versión:** 2.0  
**Estado:** propuesta funcional para revisión  
**Ámbito:** ingresos, gastos, ahorro, préstamos y resumen integrado

## 1. Objetivo

Evolucionar la aplicación existente para facilitar el control de ingresos y gastos personales y del hogar, conservando las funcionalidades actuales y el funcionamiento sin conexión.

La aplicación debe permitir conocer cuánto dinero se recibe, cuánto se gasta, qué gastos corresponden al hogar y cuáles son personales, sin registrar dos veces una misma operación.

## 2. Alcance

### Incluido

- Registro, consulta, edición y eliminación de ingresos.
- Identificación de ingresos propios y aportes familiares.
- Clasificación de gastos como personales o del hogar.
- Identificación del gasto real de alimentación y aseo del hogar.
- Resumen mensual integrado de ingresos y gastos.
- Observaciones opcionales en los movimientos.
- Conservación de registros y funcionalidades existentes.

### Excluido

- Ingresos esperados o proyectados.
- Presupuestos.
- Ahorro.
- Préstamos y deudas.
- Reparto porcentual de compras entre personas.
- Liquidaciones familiares complejas.
- Directorio completo de familiares.
- Importación obligatoria de datos históricos.
- Sincronización en la nube.
- Reproducción literal de hojas de cálculo.
- Comportamientos programados exclusivamente para meses concretos.

La ampliación aprobada de ahorro y préstamos se rige por la issue #13 del repositorio y sus tareas #14–#25. Esa decisión prevalece sobre las exclusiones históricas y la propuesta anterior de ahorro que aún aparece abajo; no se deben implementar intereses, cuotas, automatismos ni importación de Excel.

## 3. Contexto del producto

La aplicación está orientada al control de gastos personales y del hogar. Debe favorecer el registro rápido, la lectura clara y el uso por personas con diferentes niveles de experiencia tecnológica.

El contexto técnico de referencia es:

- Aplicación Android.
- Expo y React Native con TypeScript.
- React Native Paper y React Navigation Native Stack.
- Persistencia local mediante Expo SQLite.
- Arquitectura basada en funcionalidades.
- Funcionamiento offline.
- Moneda: peso colombiano (COP).

### Funcionalidades de referencia

| Funcionalidad                              | Tratamiento                                       |
|--------------------------------------------|---------------------------------------------------|
| Registro, edición y eliminación de gastos  | Conservar y extender cuando corresponda           |
| Histórico y resumen mensual                | Conservar y complementar                          |
| Desglose por categoría                     | Conservar                                         |
| Validación de fechas y formato COP         | Reutilizar                                        |
| Persistencia SQLite                        | Conservar y extender sin pérdida de datos         |
| Administración de categorías y exportación | Reutilizar si están disponibles y son compatibles |

La disponibilidad exacta de las funcionalidades existentes debe contrastarse con el código vigente antes de implementar. Este documento no certifica una revisión técnica de la rama actual.

## 4. Conceptos funcionales

| Concepto             | Definición                                                                                                |
|----------------------|-----------------------------------------------------------------------------------------------------------|
| Ingreso              | Entrada efectiva de dinero registrada en una fecha.                                                       |
| Ingreso propio       | Dinero recibido por el usuario, por ejemplo, salario u otros ingresos propios.                            |
| Aporte familiar      | Contribución económica familiar identificada como tal.                                                    |
| Categoría de ingreso | Clasificación del concepto del ingreso, como salario, aporte familiar u otros.                            |
| Origen de ingreso    | Distinción entre ingreso propio y familiar.                                                               |
| Gasto personal       | Gasto identificado como correspondiente al ámbito personal.                                               |
| Gasto del hogar      | Gasto identificado como correspondiente al ámbito del hogar.                                              |
| Gasto real           | Valor efectivamente gastado, independientemente de la fuente de financiación.                             |
| Flujo mensual        | Diferencia entre ingresos y gastos contabilizados bajo una misma regla.                                   |
| Excedente familiar   | Diferencia entre aportes aplicables y gastos acordados del hogar; requiere reglas de cálculo específicas. |

La categoría del gasto define su clasificación personal o del hogar, configurada en la categoría; los históricos conservan su clasificación guardada como instantánea y los gastos antiguos sin clasificar permanecen así.

## 5. Requerimientos funcionales

### RF-01. Registro de ingresos

La aplicación debe permitir registrar ingresos propios y aportes familiares dentro de una misma funcionalidad.

Datos funcionales mínimos:

- Monto.
- Fecha efectiva.
- Categoría de ingreso.
- Origen.
- Observación opcional.

No se deben registrar como ingresos los valores esperados que aún no se han recibido.

**Criterios de aceptación**

- Se puede registrar un ingreso propio.
- Se puede registrar un aporte familiar.
- Los movimientos se identifican en el mes correspondiente.
- Los datos permanecen disponibles después de reiniciar la aplicación.

### RF-02. Consulta, edición y eliminación de ingresos

La aplicación debe permitir consultar y administrar los ingresos registrados, reutilizando los patrones de interacción existentes cuando sean compatibles.

**Criterios de aceptación**

- Se pueden consultar los ingresos registrados.
- Una edición actualiza el movimiento y los totales relacionados.
- Un ingreso eliminado deja de contabilizarse.
- La administración de ingresos no altera los gastos existentes.

### RF-03. Categorías de ingresos

La aplicación debe permitir distinguir los conceptos de ingreso.

Las categorías de ingreso se gestionan en la misma tabla de categorías, con naturaleza de ingreso. El catálogo de categorías de ingreso es: Salario, Aporte familiar, Otros ingresos y Otros aportes familiares; cada categoría tiene su origen asociado.

El catálogo definitivo debe respetar las decisiones funcionales aprobadas y la gestión de categorías disponible.

**Criterios de aceptación**

- Los tipos de ingreso pueden distinguirse en el registro y la consulta.
- Las categorías de gastos existentes conservan su comportamiento.
- No se crea una administración duplicada si la existente puede reutilizarse de manera clara.

### RF-04. Origen de los ingresos

La aplicación debe diferenciar ingresos propios y familiares. El origen del ingreso se deriva de la categoría de ingreso.

No se requiere inicialmente identificar individualmente a cada familiar.

**Criterios de aceptación**

- El origen (propio o familiar) se deriva de la categoría de ingreso.
- El origen se guarda como instantánea en el movimiento.
- La información del origen puede utilizarse en el resumen mensual.
- No es obligatorio crear un directorio de personas.

### RF-05. Clasificación de gastos

La aplicación debe permitir identificar los gastos como personales o del hogar, manteniendo las categorías existentes. La categoría del gasto define la clasificación (Personal o Del hogar) y el formulario la muestra derivada.

**Criterios de aceptación**

- La categoría del gasto define la clasificación Personal o Del hogar; el formulario muestra la clasificación derivada.
- Los totales personales y del hogar reflejan los movimientos correspondientes.
- Los gastos históricos sin clasificar permanecen sin clasificar y no se reclasifican automáticamente (DF-04).

### RF-06. Gasto real de alimentación y aseo

La aplicación debe permitir identificar cuánto se gasta realmente en alimentación y aseo del hogar, independientemente de la fuente de financiación.

Una misma compra debe registrarse y contabilizarse una sola vez. No se exige descomponer cada compra entre familiares.

**Criterios de aceptación**

- El gasto real del hogar puede consultarse por categoría.
- Una compra registrada una vez se contabiliza una sola vez.
- Las observaciones permiten explicar situaciones particulares.
- El tratamiento de pagos directos realizados por familiares debe ajustarse a la regla aprobada antes de calcular dinero disponible o excedentes.

### RF-07. Resumen mensual integrado

La aplicación debe complementar el resumen mensual para mostrar información de ingresos y gastos del período seleccionado.

Información funcional requerida:

- Ingresos propios.
- Aportes familiares.
- Gastos personales.
- Gastos del hogar.
- Totales por categoría cuando corresponda.

**Criterios de aceptación**

- El resumen corresponde al mes seleccionado.
- Los totales se actualizan después de registrar, editar o eliminar movimientos.
- Un mes sin movimientos presenta un estado vacío comprensible.
- No se presentan cálculos de dinero disponible o excedente sin reglas definidas.

### RF-08. Diferencias entre aportes y gastos

La aplicación podrá mostrar diferencias entre aportes familiares y gastos aplicables cuando se apruebe la regla de cálculo.

La diferencia debe ser un resultado informativo, no un movimiento adicional creado automáticamente.

**Criterios de aceptación**

- La regla identifica qué ingresos y gastos se comparan.
- Se contempla el caso en que el aporte sea igual, superior o inferior al gasto.
- La diferencia no genera automáticamente un gasto, ingreso, ahorro o deuda.
- Una misma operación no se contabiliza dos veces.

### RF-09. Observaciones

La aplicación debe permitir guardar observaciones opcionales para explicar situaciones particulares sin convertir el registro en un formulario complejo.

**Criterios de aceptación**

- La observación puede guardarse y consultarse.
- No es obligatoria para un registro normal.
- No modifica los cálculos.
- No sustituye un dato estructurado necesario para calcular correctamente.

### RF-10. Conservación de datos

Las nuevas funcionalidades deben conservar los gastos, categorías e histórico existentes.

Los cambios necesarios en persistencia deben preservar la información almacenada y permitir la actualización de instalaciones existentes.

**Criterios de aceptación**

- Los registros anteriores siguen disponibles después de actualizar.
- Los totales históricos no se alteran por una reclasificación implícita.
- Los cambios de base de datos son compatibles con instalaciones que ya contienen información.
- La conservación de datos se comprueba con una base representativa.

Los atributos de la categoría (clasificación, origen, comportamiento económico, grupo de comparación) se guardan como instantánea en cada movimiento; los cambios posteriores en la categoría solo afectan los movimientos nuevos. Las categorías de sistema de préstamos son especiales y no reemplazan el modelo estructurado de préstamos.

## 6. Reglas de negocio

| ID    | Regla                                                                                                                  | Estado              |
|-------|------------------------------------------------------------------------------------------------------------------------|---------------------|
| RN-01 | Los ingresos propios y los aportes familiares comparten una funcionalidad.                                             | Confirmada          |
| RN-02 | Solo se registran ingresos efectivos, no esperados.                                                                    | Confirmada          |
| RN-03 | Los movimientos se representan mediante montos positivos y el tipo de operación determina su naturaleza.               | Propuesta           |
| RN-04 | La clasificación personal/hogar del gasto se deriva de la categoría del gasto.                                         | Confirmada          |
| RN-05 | Una misma compra se contabiliza una sola vez.                                                                          | Confirmada          |
| RN-06 | La diferencia entre aporte y gasto no crea automáticamente otro movimiento.                                            | Propuesta funcional |
| RN-07 | El dinero administrado por terceros no debe tratarse como disponible del usuario sin una regla de recepción aplicable. | Propuesta           |
| RN-08 | Las excepciones de meses concretos no justifican código específico para esos meses.                                    | Confirmada          |
| RN-09 | El tratamiento de sobrantes y movimientos entre meses requiere definición.                                             | Pendiente           |
| RN-10 | El conjunto exacto de categorías aplicables a la comparación de alimentación y aseo requiere definición.               | Pendiente           |

Las reglas marcadas como propuestas o pendientes no deben considerarse aprobadas automáticamente.

## 7. Caso funcional de referencia

### Aporte familiar para alimentación y aseo

Una persona aporta \$1.000.000 para alimentación y aseo del hogar. Durante el mes se gastan realmente \$1.250.000.

| Concepto             |       Valor |
|----------------------|------------:|
| Aporte familiar      | \$1.000.000 |
| Gasto real del hogar | \$1.250.000 |
| Diferencia           |   \$250.000 |

Si el aporte fue recibido y las compras se registraron, la diferencia representa el exceso del gasto respecto del aporte. No constituye un segundo gasto.

Si el familiar administra directamente el dinero y realiza los pagos, la aplicación debe poder distinguir el gasto real del dinero efectivamente disponible para el usuario. El mecanismo concreto de identificación del pagador y la contabilización en el resumen requieren definición antes de implementar el cálculo.

## 8. Requisitos de experiencia y funcionamiento

- Registro rápido y con la menor cantidad de pasos razonable.
- Lenguaje cotidiano y comprensible.
- Botones y acciones fáciles de identificar.
- Formularios claros y con validaciones comprensibles.
- Información legible para usuarios de diferentes edades y niveles de experiencia tecnológica.
- Funcionamiento sin conexión.
- Persistencia local.
- Formato consistente de moneda COP y fechas.
- Conservación de la arquitectura y componentes existentes cuando sean compatibles.
- Protección de los datos almacenados.
- Cambios incrementales y verificables.

## 9. Criterios globales de aceptación

La evolución funcional se considerará satisfactoria cuando:

1.  El usuario pueda registrar ingresos propios y aportes familiares en una misma funcionalidad.
2.  Pueda consultar, editar y eliminar ingresos.
3.  Pueda diferenciar gastos personales y del hogar.
4.  Pueda identificar gastos reales de alimentación y aseo sin duplicación.
5.  Pueda consultar ingresos y gastos del mes seleccionado.
6.  Los datos permanezcan disponibles sin conexión y después de reiniciar.
7.  Las operaciones de edición y eliminación actualicen los totales.
8.  Los gastos y registros anteriores permanezcan disponibles tras actualizar.
9.  Los cálculos de flujo y excedentes se implementen únicamente con reglas verificables.
10. No se incorporen funcionalidades expresamente excluidas.

## 10. Definiciones funcionales para implementación

La tabla conserva los identificadores de las definiciones funcionales. Las decisiones aprobadas se documentan como resueltas; las pendientes no deben implementarse hasta recibir aprobación.

| ID    | Definición                                                                                  | Relevancia                                                        |
|-------|---------------------------------------------------------------------------------------------|-------------------------------------------------------------------|
| DF-01 | Tratamiento de pagos directos realizados por familiares y dinero administrado por terceros. | Resuelta por aprobación del usuario (2026-12-27): los gastos del hogar se contabilizan aunque los haya pagado otra persona. No se modela pagador ni dinero administrado por terceros en esta fase. |
| DF-02 | Categorías exactas de alimentación y aseo que participan en la comparación.                 | Resuelta por aprobación del usuario (2026-12-27): categorías iniciales de comparación: Alimentación, Servicios, Salud y Otros. |
| DF-03 | Tratamiento de sobrantes y movimientos correspondientes a meses diferentes.                 | Resuelta por aprobación del usuario (2026-12-27): el dinero disponible es un indicador relacionado con el ahorro; no se considera automáticamente dinero ahorrado ni se traslada entre meses. |
| DF-04 | Valor inicial y tratamiento de la clasificación personal/hogar para registros existentes.   | Resuelta por aprobación del usuario (2026-12-27): los registros existentes permanecen sin clasificar y la migración no los reclasifica; la clasificación de los gastos nuevos se deriva de la categoría del gasto. |
| DF-05 | Definición precisa de flujo mensual y dinero disponible.                                    | Resuelta por aprobación del usuario (2026-12-27): se muestran dos flujos informativos: (1) ingresos propios − gastos totales + ingresos adicionales; (2) resultado anterior + aportes familiares recibidos. Los ingresos propios se separan en base y adicionales (categoría Otros ingresos de origen propio) sin duplicar montos. |
| DF-06 | Reglas para incorporar resultados mensuales al ahorro y administrar su saldo.               | Propuesta documentada en `PROPUESTA_AHORRO_FUTURO.md`; pendiente de aprobación. |

Las particularidades observadas en hojas de cálculo de meses concretos deben contrastarse con la regla general antes de trasladarse a la aplicación. No se deben reproducir ajustes aislados sin comprobar su significado.

## 11. Propuesta de ahorro futuro

La propuesta de reglas, dependencias y decisiones pendientes para un futuro módulo de ahorro está en [PROPUESTA_AHORRO_FUTURO.md](PROPUESTA_AHORRO_FUTURO.md). El módulo sigue excluido de la funcionalidad implementada hasta que sus decisiones se aprueben y se autorice una fase de implementación.

------------------------------------------------------------------------

**Control del documento:** actualizar este archivo cuando cambie el alcance o se aprueben reglas funcionales. Mantener estables los identificadores de requerimientos y reglas para facilitar su referencia desde tareas de desarrollo.
