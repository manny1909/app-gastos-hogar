# Línea base visual

Capturas de la aplicación observada en el emulador Android el **29 de diciembre de 2026**. Esta línea base contiene **46 screenshots PNG originales** organizados por área funcional.

## Cómo se obtuvo

- Las imágenes se capturaron directamente de la app en ejecución mediante `adb screencap`.
- No se recortaron, editaron, generaron ni simularon imágenes.
- Se usaron los datos locales que ya existían en la app; no se crearon movimientos para preparar la línea base.
- Los formularios vacíos se cancelaron. Los estados de validación se mostraron sin guardar. Las confirmaciones de pago, eliminación y corrección se cancelaron.
- La búsqueda sin resultados usa una consulta temporal (`zzbaseline_no_match`); no crea ni modifica registros.
- Se abrió la hoja del sistema para compartir el CSV y se cerró sin elegir un destino ni enviar el archivo.

## Capturas

### Gastos, histórico, resumen y exportación

| Archivo | Estado |
| --- | --- |
| [01-home-list-top.png](expenses/01-home-list-top.png) | Inicio: gastos recientes |
| [02-home-list-bottom.png](expenses/02-home-list-bottom.png) | Inicio: desplazamiento al final de la lista |
| [03-new-expense-form.png](expenses/03-new-expense-form.png) | Formulario de gasto vacío |
| [04-new-expense-category-menu.png](expenses/04-new-expense-category-menu.png) | Opciones del selector de categoría |
| [05-new-expense-date-picker.png](expenses/05-new-expense-date-picker.png) | Selector nativo de fecha |
| [06-new-expense-required-validation.png](expenses/06-new-expense-required-validation.png) | Validación del formulario vacío |
| [07-history-list-top.png](expenses/07-history-list-top.png) | Histórico de gastos |
| [08-history-list-scroll.png](expenses/08-history-list-scroll.png) | Histórico desplazado |
| [09-history-no-results.png](expenses/09-history-no-results.png) | Búsqueda sin coincidencias |
| [10-summary-december-top.png](expenses/10-summary-december-top.png) | Resumen de diciembre de 2026 |
| [11-summary-december-flows.png](expenses/11-summary-december-flows.png) | Flujos informativos del mes |
| [12-summary-december-balances.png](expenses/12-summary-december-balances.png) | Saldos y operaciones especiales |
| [13-summary-december-breakdown.png](expenses/13-summary-december-breakdown.png) | Clasificación y distribución por categoría |
| [14-summary-november-empty.png](expenses/14-summary-november-empty.png) | Resumen de un mes sin registros |
| [15-month-detail-december-top.png](expenses/15-month-detail-december-top.png) | Detalle mensual: totales y clasificación |
| [16-month-detail-december-breakdown.png](expenses/16-month-detail-december-breakdown.png) | Detalle mensual: categorías e inicio de la lista |
| [17-month-detail-december-expenses.png](expenses/17-month-detail-december-expenses.png) | Detalle mensual: lista desplazada |
| [18-month-detail-november-empty.png](expenses/18-month-detail-november-empty.png) | Detalle mensual sin gastos |
| [19-export-screen.png](expenses/19-export-screen.png) | Pantalla de exportación CSV |
| [20-export-share-sheet.png](expenses/20-export-share-sheet.png) | Hoja de compartir del sistema, cerrada sin seleccionar destino |

### Ingresos

| Archivo | Estado |
| --- | --- |
| [01-list-december.png](incomes/01-list-december.png) | Lista de ingresos del mes |
| [02-month-picker.png](incomes/02-month-picker.png) | Selector de mes |
| [03-new-income-form.png](incomes/03-new-income-form.png) | Formulario de ingreso vacío |
| [04-category-menu.png](incomes/04-category-menu.png) | Opciones del selector de categoría |
| [05-date-picker.png](incomes/05-date-picker.png) | Selector nativo de fecha |
| [06-required-validation.png](incomes/06-required-validation.png) | Validación del formulario vacío |
| [07-empty-month-november.png](incomes/07-empty-month-november.png) | Lista vacía de noviembre de 2026 |

### Categorías

| Archivo | Estado |
| --- | --- |
| [01-list.png](categories/01-list.png) | Categorías existentes |
| [02-new-expense-category-form.png](categories/02-new-expense-category-form.png) | Formulario de categoría de gasto, sin guardar |
| [03-edit-system-category-form.png](categories/03-edit-system-category-form.png) | Edición de categoría del sistema, cancelada |
| [04-new-income-category-form.png](categories/04-new-income-category-form.png) | Formulario de categoría de ingreso, sin guardar |

### Préstamos

| Archivo | Estado |
| --- | --- |
| [01-list-all.png](loans/01-list-all.png) | Lista general de préstamos |
| [02-list-debts-filter.png](loans/02-list-debts-filter.png) | Filtro de préstamos que debo |
| [03-search-no-results.png](loans/03-search-no-results.png) | Búsqueda sin resultados; consulta temporal |
| [04-detail-top.png](loans/04-detail-top.png) | Detalle de préstamo y pagos |
| [05-detail-payments-scroll.png](loans/05-detail-payments-scroll.png) | Detalle desplazado hasta el formulario de devolución |
| [06-payment-form-empty.png](loans/06-payment-form-empty.png) | Formulario de devolución vacío |
| [07-payment-form-temporary-amount.png](loans/07-payment-form-temporary-amount.png) | Monto temporal de prueba; no enviado |
| [08-payment-confirmation-unconfirmed.png](loans/08-payment-confirmation-unconfirmed.png) | Confirmación de devolución, cancelada |
| [09-remove-payment-confirmation-unconfirmed.png](loans/09-remove-payment-confirmation-unconfirmed.png) | Confirmación de eliminación de pago, cancelada |

### Ahorro

| Archivo | Estado |
| --- | --- |
| [01-overview-contribution-form.png](savings/01-overview-contribution-form.png) | Saldo, aporte y acceso al historial |
| [02-withdrawal-validation.png](savings/02-withdrawal-validation.png) | Retiro seleccionado y validación del límite |
| [03-history.png](savings/03-history.png) | Historial de movimientos de ahorro |
| [04-correction-dialog-unconfirmed.png](savings/04-correction-dialog-unconfirmed.png) | Diálogo de corrección, cancelado |

### Más opciones

| Archivo | Estado |
| --- | --- |
| [01-more-options-top.png](settings/01-more-options-top.png) | Tema actual y accesos a categorías y préstamos |
| [02-more-options-bottom.png](settings/02-more-options-bottom.png) | Acceso a exportación y final de la pantalla |

## Cobertura y limitaciones

- Se cubrieron las cinco pestañas principales, los formularios y selectores observables, categorías, préstamos, ahorro, exportación, estados vacíos y confirmaciones no ejecutadas.
- Ahorro se abrió desde **Resumen → Ver ahorro**; no se observó un acceso directo a esa pantalla en **Más**.
- El acceso flotante **Tools** de Expo Go aparece superpuesto en la parte superior derecha de las capturas. No forma parte de la app y no se eliminó ni ocultó editando las imágenes.
- Se dejó el tema oscuro tal como estaba; no se cambió la preferencia para capturar las variantes clara o automática.
- Se documentan los estados seguros y accesibles durante la inspección; no se ejecutaron altas, cambios, pagos, correcciones ni eliminaciones para generar ejemplos.
- Esta documentación es una referencia visual, no una prueba automatizada ni una certificación de funcionamiento en todos los dispositivos Android.
