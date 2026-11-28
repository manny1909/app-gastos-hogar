# AGENTS.md

## 1. Contexto del proyecto

Es una aplicación Android y utiliza:

- Expo.
- React Native.
- TypeScript.
- React Native Paper.
- React Navigation Native Stack.
- Expo SQLite.
- Jest y jest-expo.

Antes de realizar cualquier modificación, leer `ARQUITECTURA.md`.

## 2. Estado funcional

Antes de implementar una funcionalidad, comprobar qué partes ya existen y cuáles faltan. No duplicar funcionalidades.


## 3. Arquitectura

El proyecto utiliza una arquitectura basada en funcionalidades (Feature-Based Architecture).

Reglas obligatorias:

- Respetar la estructura y responsabilidades existentes.
- Reutilizar componentes, hooks, utilidades y repositorios.
- No acceder directamente a SQLite desde las pantallas.
- Mantener la persistencia en los repositorios correspondientes.
- Mantener las reglas de negocio fuera de los componentes visuales.
- Evitar dependencias circulares.
- Utilizar los aliases configurados en TypeScript.
- Preferir soluciones simples y mantenibles.

No introducir sin justificación:

- Redux.
- Expo Router.
- Clean Architecture completa.
- CQRS.
- Event Bus.
- Inyección de dependencias compleja.
- Capas o abstracciones innecesarias.

No reorganizar carpetas ni mover archivos por razones exclusivamente estéticas.

## 4. Protección de datos y SQLite

Reglas obligatorias:

- No modificar migraciones que ya hayan sido aplicadas.
- Realizar los cambios del esquema mediante nuevas migraciones versionadas.
- Verificar la compatibilidad con bases de datos existentes.
- No cambiar formatos o tipos de almacenamiento sin justificación técnica y un plan de compatibilidad.


La aplicación debe conservar su funcionamiento completamente offline.

## 5. Experiencia de usuario y accesibilidad

El público objetivo comprende personas de 25 a 70 años con diferentes niveles de experiencia tecnológica.

Priorizar:

- Lectura clara y tamaños de texto adecuados.
- Botones visibles y fáciles de identificar.
- Formularios sencillos.
- Registro rápido de gastos.
- Lenguaje cotidiano.
- Mensajes de error comprensibles.
- Prevención de errores.
- Contraste visual adecuado.
- Áreas táctiles suficientemente grandes.
- Etiquetas accesibles para controles interactivos.

Evitar interfaces complejas, formularios extensos y pasos innecesarios.


## 6. Procedimiento antes de implementar

Antes de modificar código:

1. Identificar el requerimiento y el resultado esperado.
2. Leer `ARQUITECTURA.md` y AGENTS.md aplicables al directorio antes de modificar archivos.
3. Inspeccionar los archivos relacionados.
4. Identificar funcionalidades existentes y posibles duplicidades.
5. Revisar las dependencias y convenciones actuales.
6. Determinar los archivos que necesitan modificaciones.
7. Definir criterios de aceptación.
8. Identificar riesgos de regresión y afectación de datos.

Si falta información esencial, formular una pregunta concreta antes de asumir comportamientos.

No comenzar implementaciones extensas sin delimitar su alcance.

## 7. Implementación

- Implementar únicamente lo solicitado para la fase actual.
- Realizar el menor cambio completo que resuelva correctamente el requerimiento.
- Corregir las causas raíz, no solamente los síntomas.
- Reutilizar el código existente cuando corresponda.
- Mantener TypeScript estricto.
- Respetar las convenciones del proyecto.
- Manejar adecuadamente errores y estados de carga.
- Evitar modificar archivos ajenos al requerimiento.
- No realizar refactorizaciones generales sin autorización.
- No implementar funcionalidades futuras anticipadamente.
- No cambiar contratos ni comportamientos existentes sin justificación.

Priorizar las dependencias y capacidades que ya están disponibles.

## 8. Pruebas y verificación

Después de implementar:

1. Revisar todos los archivos modificados.
2. Ejecutar las pruebas pertinentes.
3. Ejecutar la comprobación de TypeScript cuando corresponda.
4. Revisar posibles regresiones.
5. Verificar las operaciones de persistencia cuando se modifique SQLite.
6. Informar las verificaciones que no pudieron realizarse.

Comandos disponibles:

- `npm test`
- `npm run typecheck`

No afirmar que una prueba pasó si no se ejecutó.

No afirmar que la aplicación funciona en Android si no se verificó en un dispositivo o emulador.

Distinguir entre revisión de código, pruebas automatizadas, pruebas en dispositivo y compilación Android.

## 9. Documentación

Actualizar la documentación cuando los cambios afecten:

- La arquitectura.
- Las responsabilidades de los módulos.
- El esquema de SQLite.
- Las entidades o contratos.
- El comportamiento funcional.
- Las dependencias.
- Los procedimientos de desarrollo.

No documentar funcionalidades futuras como si estuvieran implementadas ni duplicar información innecesariamente.

## 10. Git y autorización

- No realizar push sin autorización expresa.
- No realizar merge sin autorización expresa.
- No modificar GitHub sin autorización expresa.
- No ejecutar operaciones destructivas de Git.
- No eliminar cambios existentes del usuario.
- No sobrescribir trabajo de otros agentes.
- Revisar el diff antes de finalizar.
- No incluir credenciales, secretos ni archivos locales.


## 11. Informe de finalización

Al terminar cada fase, informar:

1. Objetivo implementado.
2. Archivos modificados.
3. Cambios realizados.
4. Pruebas ejecutadas y resultados.
5. Limitaciones o verificaciones pendientes.
6. Riesgos o recomendaciones relevantes.

No declarar una fase completamente verificada si quedan criterios de aceptación pendientes. Identificar expresamente lo que no pudo comprobarse.

