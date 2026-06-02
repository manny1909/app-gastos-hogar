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
