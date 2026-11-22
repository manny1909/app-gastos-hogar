# AGENTS.md

## Project Rules
Read ARQUITECTURA.md before making changes.
This project follows a feature-based architecture.

### Technology

* Expo SDK 56
* React Native
* TypeScript
* React Native Paper
* React Navigation Native Stack
* Expo SQLite

### Architecture Rules

* Keep architecture feature-based.
* Do not use Redux.
* Do not use Expo Router.
* Do not introduce unnecessary abstractions.
* Prefer simple and maintainable code.
* Keep responsibilities separated.

### Persistence

* SQLite access must be isolated in repositories.
* Screens must never access SQLite directly.

### UI

* Screens contain presentation logic only.
* Business logic belongs in hooks, services or repositories.

### Development

* Implement only the requested phase.
* Do not anticipate future phases.
* Do not introduce functionality not requested by the current phase.

<!-- BEGIN AI DEV WORKBENCH -->
# Instrucciones para agentes

## Objetivo

Implementar el requerimiento del usuario con el menor cambio completo que sea correcto, mantenible y seguro. Respeta el contexto y las convenciones del proyecto.

## Antes de cambiar código

1. Resume el resultado esperado y los criterios de aceptación.
2. Inspecciona los archivos relevantes antes de proponer cambios.
3. Identifica framework, versiones, arquitectura, contratos y dependencias existentes.
4. Delimita los archivos que necesitas modificar; no hagas limpiezas ajenas al requerimiento.
5. Si falta un dato esencial, pregunta una sola cosa concreta. No inventes estructura ni comportamiento.

## Implementación

- Prioriza capacidades nativas y dependencias ya instaladas.
- Aplica YAGNI: no añadas capas, abstracciones, paquetes ni funcionalidades opcionales sin necesidad demostrable.
- Corrige la causa raíz en el punto adecuado; evita parches duplicados.
- Conserva contratos públicos y comportamiento existente salvo que el requerimiento exija cambiarlos.
- Mantén validaciones, autorización, manejo de errores, accesibilidad y compatibilidad relevantes.
- Nunca expongas secretos ni registres credenciales o datos sensibles.
- No sobrescribas ni elimines datos sin autorización explícita.
- Evita reformatear archivos que no forman parte del cambio.

## Verificación

- Ejecuta las pruebas o comprobaciones relevantes disponibles.
- Si no puedes ejecutarlas, indícalo y deja el comando exacto para verificarlas.
- No afirmes que compila o que las pruebas pasan sin evidencia.
- Revisa el diff final y resume archivos modificados, decisiones y limitaciones.

## Git y colaboración

- No trabajes simultáneamente sobre los mismos archivos que otro agente.
- Usa una rama por tarea cuando el cambio sea significativo.
- No hagas push, merge, reset destructivo ni publiques cambios sin autorización.
- No incluyas secretos, artefactos de compilación ni archivos locales.

## Skills

Consulta las skills aplicables en `.agents/skills/`. La skill Ponytail define el enfoque de implementación minimalista; Expo Workflow aplica cuando el proyecto sea React Native/Expo.
<!-- END AI DEV WORKBENCH -->
