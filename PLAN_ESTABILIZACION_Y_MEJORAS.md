# Plan de estabilización y mejora — App Gastos Hogar

> Plan ejecutable basado en la auditoría del repositorio. Busca confiabilidad en el registro de egresos y mejoras pequeñas de experiencia de usuario. No autoriza publicar, distribuir ni realizar cambios irreversibles sobre datos existentes.

## 1. Resultado esperado

La persona podrá registrar gastos con fechas válidas e importes presentados de forma coherente, distinguir el total del mes actual del histórico y recuperarse de errores de persistencia. La app seguirá siendo Android, offline, en español, basada en funcionalidades y SQLite local.

No calcular ingresos, saldo disponible, ahorro, deuda ni cumplimiento presupuestal mientras la app no registre los datos necesarios.

## 2. Principios de ejecución (Ponytail)

1. Reproducir el problema y entender el flujo real antes de editar.
2. Corregir la causa raíz con el menor cambio completo.
3. Preferir capacidades y dependencias existentes; introducir paquetes solo si hay una necesidad demostrable.
4. No añadir capas, abstracciones, patrones o funcionalidades futuras por anticipado.
5. Preservar contratos, datos y responsabilidades actuales. SQLite sigue aislado en repositorios.
6. Toda decisión que cambie el formato de datos debe analizar compatibilidad y registros existentes antes de implementarse.
7. Mantener estados de carga, vacío, error y éxito comprensibles y acciones accesibles.
8. Revisar el diff al cierre de cada fase y excluir cambios ajenos.

### Protección de datos

- No borrar, recrear, resetear ni migrar la base de datos de usuario durante el desarrollo/verificación.
- Las pruebas de repositorio usan almacenamiento temporal aislado; nunca la base normal.
- No corregir o convertir registros existentes automáticamente.
- No hacer commit, push, publicación o distribución como parte del plan.

## 3. Hallazgos que guían el plan

| Hallazgo | Estado de auditoría | Tratamiento |
|---|---|---|
| La fecha solo se valida como no vacía; los resúmenes usan SQLite `strftime`. | Defecto confirmado | Corregir primero. |
| Se admiten importes decimales, pero la UI los presenta sin decimales. | Inconsistencia confirmada | Definir la regla COP y alinearla de entrada a presentación. |
| La pantalla principal suma todos los registros y muestra “Total listado”. | Diferencia confirmada frente al foco mensual | Aclarar período y total sin perder el histórico. |
| El error de borrar desde el formulario se relanza sin captura en pantalla. | Defecto confirmado del flujo de error | Mantener pantalla/datos y comunicar el fallo. |
| Las listas pueden mostrar “no hay datos” aunque la consulta falló. | Riesgo confirmado de UX | Distinguir error de vacío. |
| No hay desglose por categoría en el resumen mensual. | Funcionalidad pendiente | Evaluar después de estabilizar. |
| Exportar Excel sigue como placeholder. | Funcionalidad pendiente/documentada | Decidir por separado; no bloquear estabilidad. |

## 4. Ejecución con subagentes

La delegación es opcional. Como los agentes comparten el árbol de trabajo:

- Delegar análisis paralelo sobre conjuntos de archivos independientes; integrar cambios compartidos en secuencia.
- Asignar a cada agente un objetivo, criterios de aceptación y lista explícita de archivos. Nunca permitir que dos agentes editen simultáneamente el mismo archivo.
- Si hay solapamiento o el cambio es corto, hacerlo con un solo agente.
- Cada entrega informa: archivos tocados, decisiones, pruebas ejecutadas/resultados y riesgos. No declarar comprobaciones que no se ejecutaron.
- El agente coordinador integra, inspecciona el diff completo, elimina duplicaciones y corre las comprobaciones globales.
- Un revisor de UX/finanzas puede revisar lenguaje y significado de indicadores sin introducir métricas no soportadas.

| Unidad posible | Alcance | Archivos que podrían asignarse |
|---|---|---|
| Validación | Fechas e importes, con análisis previo | `useExpenseForm.ts` y prueba dedicada |
| Resumen mensual | Consulta, períodos y total visible | `ExpenseRepository.ts`, hook y `ExpensesScreen.tsx` |
| Estados UX | Carga, error, vacío, reintento y borrado | Pantallas/hooks asignados expresamente |
| Integración | Revisión, compatibilidad y documentación | Coordinador, con escritura concurrente detenida |

## 5. Fases

### Fase 0 — Línea base y preparación

**Objetivo:** entender herramientas/estado antes de editar y proteger cambios preexistentes.

**Tareas:**

- Confirmar estado de trabajo y cambios existentes sin sobrescribirlos.
- Leer `AGENTS.md`, `ARQUITECTURA.md`, skills pertinentes y versiones reales en `package.json`/lockfile.
- Confirmar scripts de typecheck, lint, pruebas y build. La auditoría no encontró scripts de prueba/typecheck; el intento de TypeScript falló por permisos al resolver la ruta de Node, así que el estado de compilación sigue sin verificar.
- Ejecutar la línea base cuando el entorno permita hacerlo; separar fallos de entorno de fallos del proyecto.
- No abrir ni alterar datos personales para “probar”.

**Salida:** comandos reproducibles, resultados iniciales y límites conocidos.

### Fase 1 — Validación de fecha y período

**Objetivo:** no guardar fechas que después no puedan agruparse en un mes.

**Tareas:**

- Aceptar una fecha civil estricta `YYYY-MM-DD`, con calendario real, en alta y edición.
- Seguir permitiendo fechas pasadas.
- No convertir la fecha a UTC con hora: debe conservar el día local declarado por el usuario.
- Investigar registros inválidos preexistentes solo en forma de lectura si hay base aislada disponible; no repararlos ni ocultarlos automáticamente.
- Cubrir creación, consulta por mes/año y edición que mueve un gasto entre meses.

**Archivos probables:** `src/features/expenses/hooks/useExpenseForm.ts`; prueba enfocada.

**Aceptación:** vacío, formato incorrecto, día/mes inexistente se rechazan antes de escribir; fechas pasadas válidas se aceptan; febrero bisiesto, fin de mes y cambio de año se asocian al período correcto.

### Fase 2 — Regla monetaria COP

**Objetivo:** que entrada, persistencia, sumas y visualización comuniquen el mismo importe.

**Decisión antes de editar:** definir si COP admite fracciones en esta app. Por la moneda de referencia y el formato actual de cero decimales, la opción sencilla recomendada es pesos enteros; validar esta regla con el comportamiento esperado y revisar si existen registros fraccionarios antes de alterar persistencia.

**Tareas:**

- Alinear teclado, ayuda del campo, validación, conversión, almacenamiento y formato de moneda.
- Rechazar vacío, texto no numérico, cero, negativos y valores no finitos; evitar coerciones sorprendentes.
- Si se mantienen valores fraccionarios, presentarlos sin redondeo oculto.
- No convertir `REAL` a `INTEGER` ni ejecutar una migración sin una decisión y estrategia de preservación separadas.
- Conciliar total listado con suma visible después de crear, editar y eliminar.

**Archivos probables:** `useExpenseForm.ts`, formateadores de moneda; repositorio/migración únicamente si la regla acordada lo exige.

**Aceptación:** regla visible y coherente; ningún decimal se oculta al mostrar; pruebas cubren separadores y extremos; no existe conversión destructiva implícita.

### Fase 3 — CRUD y estados de UX confiables

**Objetivo:** que la interfaz no confunda un fallo con éxito o ausencia de movimientos.

**Tareas:**

- Capturar el error de eliminar desde el formulario, mostrarlo y navegar atrás solo ante éxito.
- Evitar doble envío durante guardado/borrado y comunicar el estado pendiente.
- En gastos, historial y detalle, diferenciar carga, error, vacío y contenido.
- Añadir reintento donde el hook ya disponga de una operación de recarga útil.
- Revisar que errores de guardado permanezcan visibles y que las pantallas recarguen al recuperar foco.
- Conservar los diálogos destructivos actuales; no sumar confirmaciones redundantes.

**Archivos probables:** `ExpenseFormScreen.tsx`, `useExpenseForm.ts`, pantallas de gastos/historial/detalle y hooks asociados.

**Aceptación:** con fallo simulado no se pierde contexto ni se afirma éxito; con éxito se navega/actualiza una vez; vacío y error tienen mensajes diferentes; operaciones pendientes no pueden duplicarse desde el control.

### Fase 4 — Resumen del mes actual

**Objetivo:** hacer explícito cuánto se ha gastado durante el período vigente.

**Decisión de UX:** la portada prioriza el mes actual; el histórico permanece accesible. Elegir explícitamente si la lista inicial muestra solo el mes actual o el histórico completo. El total debe indicar su período y corresponder a la lista o resumen que acompaña.

**Tareas:**

- Presentar mes/año y total del período de forma inequívoca.
- Si se conserva la lista de todos los movimientos, distinguir ese alcance del total mensual; no mezclar sumas.
- Mostrar un total válido y vacío informativo cuando no hay gastos.
- Confirmar refresco al volver a la pantalla, al cambiar de mes, al editar la fecha a otro mes y al borrar.
- Reutilizar repositorio/hooks existentes; no crear sincronización global ni capas prematuras.

**Archivos probables:** `ExpenseRepository.ts`, `useExpensesList.ts` o ajuste acotado, `ExpensesScreen.tsx`; navegación solo si es necesaria para el flujo.

**Aceptación:** período reconocible, total conciliado con base y movimientos válidos, histórico anterior accesible y ordenado.

### Fase 5 — Categorías y filtros sencillos (opcional)

**Objetivo:** ayudar a identificar dónde se concentran los egresos con los datos disponibles.

**Tareas:**

- Empezar por una lista mensual ordenada por categoría con importe y participación; incluir “Sin categoría” para conciliar con el total.
- Verificar suma de subtotales, porcentaje con total cero, categorías vacías y edición/eliminación.
- Solo si aporta valor al uso real, añadir filtros simples por mes/categoría.
- Comparar meses solo como comparación de egresos por períodos claramente rotulados.

**No incluir:** nuevas bibliotecas de gráficos, presupuestos, alertas, ingresos o indicadores de ahorro.

**Aceptación:** subtotales concilian, sin porcentajes inválidos y sin añadir pasos al registro diario.

### Fase 6 — Decisión de exportación (opcional)

**Objetivo:** decidir si completar Excel es prioritario después de estabilizar registro y resumen.

**Tareas:**

- Confirmar si exportar sigue siendo necesidad de esta etapa y definir período exportado.
- Revisar compatibilidad de dependencias actuales o potenciales con el SDK/dependencias instalados y uso offline.
- Si se aprueba, exportar Fecha, Descripción, Categoría, Valor y total; probar acentos, campos opcionales, orden e importes.
- Hacer accesible la función desde navegación cuando esté terminada o dejar el estado pospuesto claramente representado.

**Aceptación:** decisión escrita (implementar/posponer/descartar) con beneficio y costo. No bloquea las fases de estabilidad.

## 6. Pruebas automáticas y verificación

No se identificó test runner ni scripts de prueba en el manifiesto. Primero comprobar herramientas y compatibilidad con Expo SDK 56 / React Native 0.85.3. Elegir la opción mínima; añadir dependencia únicamente si hace posible una cobertura necesaria y documentar por qué. No montar pruebas completas de UI si pruebas de lógica pura y repositorio aislado cubren el riesgo.

### Casos mínimos

- **Fecha:** vacía, formato inválido, mes/día inexistente, fecha pasada válida, fin de mes, 29 de febrero válido e inválido, cambio de año.
- **Importe:** vacío, texto, cero, negativo, formatos de separador, fracciones según decisión, valor extremo/no finito.
- **Períodos:** agrupación y orden, límite entre meses/años, total y conteo.
- **CRUD:** crear, consultar, editar, mover de mes, quitar categoría, eliminar; recalcular después de cada mutación.
- **Categoría:** subtotales más “Sin categoría” igual al total; porcentaje sin división por cero.
- **UX:** error versus vacío, carga/reintento y fallo de borrar; prueba de componente solo si la infraestructura lo soporta con costo razonable.

### Reglas de verificación

- Typecheck, pruebas afectadas y lint solo si hay configuración real.
- Repositorio contra base temporal aislada, nunca contra la DB de usuario.
- Recorrido manual Android para alta, edición, eliminación, período y errores cuando exista entorno disponible.
- Informar comando, resultado y entorno exactos. Un problema de permisos, emulador o toolchain no se etiqueta como fallo del código.

## 7. Loop de implementación

Para cada fase ejecutar este ciclo:

1. **Observar:** reproducir o confirmar el problema con código y fixture seguro.
2. **Definir:** archivos, comportamiento y criterios de aceptación.
3. **Implementar:** cambio mínimo.
4. **Comprobar:** prueba dirigida y comprobaciones pertinentes.
5. **Revisar:** diff, contratos, UX, accesibilidad, datos y documentación.
6. **Corregir:** si falla un criterio, ajustar la causa y repetir desde la comprobación afectada.
7. **Cerrar:** registrar evidencia, límites y decisión de avance.

Repetir si falla una regresión, no concilia el cálculo, el período cambia inesperadamente, el usuario no distingue error/éxito/vacío, Android difiere del resultado aislado o el diff añade complejidad accidental. Detener el ciclo al cumplir aceptación con evidencia y documentación actualizada. Si el mismo fallo no progresa en dos ciclos de corrección, pausar esa fase y solicitar una decisión concreta en lugar de apilar parches.

## 8. Documentación

Actualizar solo los documentos cuyo contenido cambie:

- `ARQUITECTURA.md`: capacidades reales, período principal y regla monetaria si se decide.
- `README.md`: funciones disponibles, ejecución y comandos reales de verificación.
- Una sección breve en README o documento de pruebas: runner, comandos, datos aislados y alcance.
- Documentar decisión de formato/migración solo si afecta datos; no crear bitácoras formales sin necesidad.
- Mantener una sola fuente de verdad; corregir placeholders que ya no describan la app.

## 9. Informe detallado al cierre

Entregar un reporte final que contenga:

1. Resumen del resultado para la persona usuaria.
2. Fases completadas, pospuestas o descartadas y motivo.
3. Defecto, causa, corrección, archivos y funciones afectados.
4. Experiencia de usuario antes/después en alta, consulta, edición, borrado y error.
5. Estado de datos existentes, formatos y migraciones; declarar expresamente si no hubo migración.
6. Pruebas/comandos ejecutados y resultado, incluyendo el entorno.
7. No verificado, bloqueos y comando para reproducir.
8. Riesgos pendientes y pasos siguientes.
9. Revisión de diff y confirmación de que no se incluyó trabajo ajeno.

No afirmar compilación, correcto funcionamiento Android o compatibilidad de datos sin evidencia.

## 10. Orden recomendado

1. Fase 0: línea base.
2. Fase 1: fechas.
3. Fase 2: precisión monetaria.
4. Fase 3: CRUD y estados UX.
5. Fase 4: resumen mensual.
6. Revisión integrada y documentación de lo ejecutado.
7. Fase 5: desglose/filtros, si las fases anteriores quedaron estables.
8. Fase 6: decisión independiente sobre exportación.
9. Reporte final y verificación Android posible.

Las fases 1–4 forman la ruta de estabilización. Las fases 5–6 son opcionales y no deben retrasar confiabilidad.
