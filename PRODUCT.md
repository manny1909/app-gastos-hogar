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

- Las capacidades confirmadas actualmente son registro, edición, eliminación, clasificación Personal/Del hogar independiente de la categoría, totales mensuales por clasificación, histórico mensual, detalle de mes y desglose por categoría.
- Los gastos nuevos requieren clasificación. Los registros históricos se mantienen sin clasificar hasta que la persona los clasifique; no se les asigna una clasificación durante la migración. La descripción existente sirve como observación, sin duplicar campos.
- El producto debe conservar operación offline y compatibilidad con bases SQLite existentes.
- La propuesta visual de `design/Propuesta Verde Natural_ App de Gastos Hogar.png` fue confirmada por el usuario como referencia del resultado objetivo.
- La gestión de categorías y categorías iniciales forma parte del alcance solicitado. Las reglas de edición o eliminación de categorías usadas deben proteger los gastos existentes.
- La exportación actual genera un archivo CSV local compatible con Excel y abre el selector nativo para guardarlo o compartirlo; no genera un libro `.xlsx`.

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
