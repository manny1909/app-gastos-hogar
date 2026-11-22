---
name: expo-workflow
description: Guía práctica para implementar y mantener aplicaciones React Native con Expo y Expo Router.
---

# Expo / React Native Workflow

Aplica estas reglas solo cuando el proyecto sea React Native/Expo.

## Contexto primero

- Inspecciona `package.json`, versión de Expo SDK, React Native, Expo Router y configuración existente.
- Revisa si usa Expo Go, development build o bare workflow antes de proponer módulos nativos.
- Consulta la documentación oficial correspondiente a la versión instalada; no asumas que la API más reciente aplica al proyecto.
- Respeta la estructura de rutas y convenciones existentes.

## Implementación

- Prioriza APIs de Expo y React Native compatibles con el SDK del proyecto.
- No añadas librerías si la plataforma ya ofrece la capacidad requerida.
- Usa Expo Router si el proyecto ya lo tiene; no migres navegación por preferencia.
- Mantén componentes y lógica tan cerca como sea razonable; evita capas prematuras.
- Considera estados de carga, error, vacío y permisos cuando formen parte del flujo solicitado.
- No guardes secretos en el bundle móvil ni en variables públicas `EXPO_PUBLIC_*`.
- Para cambios nativos, comprueba si requieren development build y reconstrucción de la app.

## Verificación

- Ejecuta lint, typecheck y pruebas existentes cuando estén configurados.
- Comprueba el flujo en la plataforma objetivo; no afirmes que funciona en iOS/Android sin probarlo.
- Antes de actualizar Expo SDK, revisa la guía oficial de actualización y compatibilidad de dependencias.
- Para EAS, no publiques builds ni despliegues sin autorización explícita.

## Recursos

- Documentación: https://docs.expo.dev/
- Expo Skills: https://github.com/expo/skills

Esta skill es una guía general del workbench; las skills oficiales de Expo pueden aportar instrucciones más específicas y deben instalarse/actualizarse siguiendo su repositorio oficial.
