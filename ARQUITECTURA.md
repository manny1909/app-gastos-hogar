
# ARQUITECTURA.md

## 1. Principios generales

El proyecto utiliza una arquitectura basada en funcionalidades (Feature-Based Architecture).

Las decisiones arquitectónicas deben priorizar:

- Simplicidad y facilidad de mantenimiento.
- Separación clara de responsabilidades.
- Bajo acoplamiento entre módulos.
- Reutilización cuando exista una necesidad real.
- Escalabilidad proporcional a la complejidad del proyecto.
- Compatibilidad con el funcionamiento offline.

No introducir patrones, capas o abstracciones que no resuelvan una necesidad técnica concreta.

## 2. Organización y responsabilidades

La organización del código debe respetar las siguientes responsabilidades:

### App

Responsable de la configuración y composición general de la aplicación:

- Inicialización.
- Navegación.
- Proveedores globales.
- Configuración visual general.

No debe concentrar reglas de negocio de las funcionalidades.

### Features

Cada funcionalidad debe mantener agrupado el código relacionado con su responsabilidad.

Las funcionalidades deben procurar ser independientes y evitar dependencias innecesarias entre ellas.

### Screens

Responsables de componer las pantallas y coordinar los elementos necesarios para presentar la información.

No deben contener acceso directo a la base de datos ni concentrar reglas de negocio.

### Components

Responsables de presentar elementos visuales.

Deben ser reutilizables cuando exista una necesidad real, sin crear componentes genéricos innecesariamente.

### Hooks

Responsables de encapsular lógica de interacción, estado de interfaz y coordinación de operaciones necesarias para la presentación.

No deben convertirse en una capa adicional sin una responsabilidad clara.

### Services

Se pueden utilizar cuando una operación o regla de negocio necesita una responsabilidad independiente de la interfaz y de la persistencia.

No crear servicios que únicamente reenvíen llamadas sin aportar valor.

### Repositories

Responsables del acceso y persistencia de los datos.

Deben encapsular las operaciones de lectura, creación, actualización y eliminación correspondientes.

### Shared

Destinado exclusivamente a elementos que realmente se reutilicen entre diferentes funcionalidades.

No trasladar código a esta ubicación únicamente para evitar que pertenezca a una funcionalidad.

### Database

Responsable de la infraestructura de persistencia:

- Configuración de SQLite.
- Conexión con la base de datos.
- Migraciones.
- Utilidades de persistencia.

### Histórico combinado

La funcionalidad `features/history` es responsable de presentar gastos e ingresos en una única lista cronológica.

- `types` define el tipo discriminado `HistoryMovement` con `kind: 'expense' | 'income'`.
- `useMovementHistory` consulta en paralelo `ExpenseRepository.findAll()` e `IncomeRepository.findAll()`; si una consulta falla, descarta el resultado parcial y expone un único error con reintento.
- `utils` concentra la lógica pura de mezcla, orden determinista, agrupación por fecha, búsqueda y formato de signos y etiquetas.
- `HistoryScreen` consume el hook y la lógica pura, usa `SectionList` y abre `ExpenseForm` o `IncomeForm` según el tipo. No accede directamente a SQLite.

La navegación conserva la ruta interna `History`; el histórico no incluye movimientos de ahorro ni crea filas especiales para préstamos.

## 3. Dependencias y comunicación

Respetar los límites entre responsabilidades.

Reglas:

- Las pantallas no deben acceder directamente a SQLite.
- Los componentes visuales no deben ejecutar operaciones de persistencia.
- La interfaz no debe depender de detalles internos de la base de datos.
- Las funcionalidades deben evitar depender directamente de la implementación interna de otras funcionalidades.
- Los módulos compartidos no deben depender de funcionalidades concretas.
- Evitar dependencias circulares.
- Mantener una dirección de dependencias clara y sencilla.

Las operaciones deben utilizar la capa correspondiente según su responsabilidad, sin introducir capas intermedias innecesarias.

## 4. Estado y flujo de datos

- Mantener el estado local de interfaz cerca del componente o funcionalidad que lo utiliza.
- Compartir estado global únicamente cuando exista una necesidad real.
- Evitar duplicar información que pueda obtenerse de una fuente de datos existente.
- Mantener una única fuente de verdad para los datos persistidos.
- Separar el estado de presentación de los datos almacenados.
- Evitar modificar directamente los datos recibidos de otros componentes.
- Mantener flujos de datos predecibles.

No introducir bibliotecas de administración de estado global sin una justificación técnica.

## 5. Persistencia y funcionamiento offline

La persistencia local utiliza Expo SQLite.

Reglas:

- La base de datos debe permanecer encapsulada en la capa de persistencia.
- Las operaciones de almacenamiento deben realizarse mediante los repositorios correspondientes.
- Mantener la compatibilidad entre el código y las versiones existentes de la base de datos.
- Gestionar los cambios de esquema mediante migraciones versionadas.
- Evitar acoplar las entidades del proyecto a detalles específicos de SQLite.
- Manejar adecuadamente los errores de lectura y escritura.
- Conservar la capacidad de funcionamiento offline.

La lógica de negocio no debe depender directamente de la disponibilidad de servicios externos.

### Esquema v10 y categorías centralizadas

- La migración SQLite versión 10 agrega atributos a `categories` (naturaleza, clasificación, origen de ingreso, comportamiento, grupo de comparación, categoría de sistema y actividad). Las categorías de ingreso y las cuatro categorías especiales de préstamo se crean como categorías de sistema.
- Los gastos y los ingresos guardan una instantánea de los atributos de su categoría usados en cálculos y exportación. Cambiar los atributos de una categoría solo afecta a los movimientos nuevos; los movimientos existentes conservan su instantánea. Los gastos históricos sin clasificar permanecen sin clasificar.
- Las columnas antiguas (`expenses.classification`, `incomes.category`, `incomes.origin`) se conservan como instantánea y compatibilidad durante esta etapa.
- El modelo estructurado de préstamos (`loans` y `loan_payments`) sigue siendo la fuente de verdad de saldos y vínculos. Las categorías especiales de préstamo se asignan automáticamente a los movimientos vinculados y se ofrecen en el selector del formulario que corresponde a su flujo (gastos: préstamo realizado y devolución; ingresos: préstamo recibido y recuperación).
- `CategoryRepository` valida los atributos y protege las categorías de sistema, las especiales y las que tienen movimientos. `ExpenseRepository` e `IncomeRepository` derivan las instantáneas al crear o cambiar de categoría y rechazan la edición o eliminación directa de movimientos vinculados a préstamos. `LoanRepository` conserva la atomicidad de las operaciones y asigna la categoría especial correspondiente.
- Las reglas puras de derivación y etiquetas viven en utilidades de las funcionalidades (`categoryRules`, `category`, `labels`, `household`, `summary`); las pantallas y hooks las consumen sin acceder directamente a SQLite.

## 6. Tipado y contratos

El proyecto utiliza TypeScript en modo estricto.

Reglas:

- Definir tipos e interfaces cuando aporten claridad a los contratos.
- Evitar el uso innecesario de `any`.
- Mantener contratos coherentes entre las distintas capas.
- Evitar duplicar definiciones de tipos.
- No utilizar tipos de persistencia directamente en la interfaz cuando existan diferencias de responsabilidad.
- Utilizar los aliases configurados en TypeScript.
- Mantener las validaciones necesarias en los límites de entrada de datos.

Los contratos deben evolucionar de forma controlada para evitar incompatibilidades entre módulos.

## 7. Interfaz y navegación

La interfaz utiliza React Native Paper y la navegación utiliza React Navigation Native Stack.

Reglas:

- Mantener la navegación centralizada en su responsabilidad correspondiente.
- Evitar que las funcionalidades dependan innecesariamente de detalles de navegación.
- Separar la composición visual de las reglas de negocio.
- Reutilizar los componentes visuales existentes cuando corresponda.
- Mantener consistencia visual y comportamiento predecible.
- Evitar acoplar la lógica de negocio a componentes específicos de la interfaz.

## 8. Dependencias y soluciones técnicas

Antes de incorporar una dependencia, evaluar si el proyecto ya dispone de una capacidad que resuelva la necesidad.

Priorizar:

- Funcionalidades nativas de Expo y React Native.
- Dependencias ya instaladas.
- Soluciones sencillas y mantenibles.

No introducir sin justificación:

- Redux.
- Expo Router.
- CQRS.
- Event Bus.
- Microservicios.
- Inyección de dependencias compleja.
- Arquitecturas con capas innecesarias.
- Patrones empresariales que no respondan a una necesidad real.

## 9. Calidad y mantenibilidad

- Preferir componentes funcionales.
- Mantener funciones pequeñas y con responsabilidades claras.
- Evitar duplicación de lógica.
- Evitar abstracciones prematuras.
- Mantener un manejo coherente de errores.
- Considerar accesibilidad y facilidad de uso en las decisiones de interfaz.
- Facilitar la comprobación de la lógica mediante pruebas automatizadas cuando corresponda.

Las decisiones técnicas deben resolver necesidades actuales sin dificultar innecesariamente la evolución futura del proyecto.
