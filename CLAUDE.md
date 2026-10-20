# El Bondi (con vos a todas partes) — Guía para agentes

Juego web de tower defense invertido: el ómnibus de River atraviesa La Boca bajo el ataque de
las defensas de Boca. La estructura del repo está en el [`README.md`](README.md).

Antes de tocar código, leer:
- `docs/PROJECT_CONTEXT.md`: qué es el juego y el alcance del MVP.
- `docs/plan.md`: fases y estado.
- `docs/DECISIONES.md`: preguntas abiertas. No asumir una respuesta: si una tarea depende de una
  decisión abierta, preguntar.
- `docs/DECISIONES_TECNICAS.md`: lo que ya está decidido, incluida la arquitectura del cliente.

## Sobre Max

Max sabe de backend e infraestructura. No sabe de diseño de juegos ni de arte 3D. En esos dos
temas, explicar el porqué de cada propuesta y ofrecer el camino más simple.

## Ramas

- Todo cambio va a `develop`. Nunca se commitea directo a `main`: `main` es lo que se deploya.
- `main` recibe cambios solo por un merge desde `develop`, y solo cuando Max lo pide.

## Reglas de trabajo

- Optimizar por: jugable > correcto > claro > lindo.
- La lógica de juego vive en `frontend/src/game/` y no importa Phaser. Las escenas solo dibujan.
- Los números viven en `frontend/src/data/`: `balance.json`, `levels.json` y
  `progression.json`. Nunca hardcodeados en la lógica.
- Después de tocar cualquier archivo de `data/`, correr `npm run balance` y `npm test`. Los
  tests de `autoplay.test.ts` cuidan la curva de dificultad: se cambian a propósito, nunca para
  apagar un rojo.
- Con cada cambio de lógica de juego, sumar tests (Vitest).
- Una imagen nueva se agrega primero en `frontend/src/assetSpecs.ts` y en
  `docs/arte/PROMPTS_GPT.md`, y el código siempre tiene una forma provisoria si el PNG falta.
- Antes de commitear: `npm run lint`, `npm test` y `npm run build` en `frontend/`.
- Cambios chicos y revisables. Sin refactors "de paso".
- Si una decisión cambia, actualizar `docs/DECISIONES_TECNICAS.md` y `docs/PROJECT_CONTEXT.md`
  en el mismo cambio. Si cambia la estructura del repo, actualizar el `README.md`.

## Backend (Fase 4, todavía no existe)

- FastAPI + SQLAlchemy async + Alembic en `backend/`, con el molde del repo del Prode 2026.
- Las compras y la moneda se escriben solo desde el backend, nunca desde el cliente.
- Nada de secretos en el cliente.
