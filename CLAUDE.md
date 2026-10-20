# El Bondi (con vos a todas partes) — Guía para agentes

Juego web de tower defense invertido: el ómnibus de River atraviesa La Boca bajo el ataque de
las defensas de Boca.

Antes de tocar código, leer:
- `PROJECT_CONTEXT.md`: qué es el juego y el alcance del MVP.
- `plan.md`: fases y estado.
- `DECISIONES.md`: preguntas abiertas. No asumir una respuesta: si una tarea depende de una
  decisión abierta, preguntar.
- `DECISIONES_TECNICAS.md`: lo que ya está decidido.

## Sobre Max

Max sabe de backend e infraestructura. No sabe de diseño de juegos ni de arte 3D. En esos dos
temas, explicar el porqué de cada propuesta y ofrecer el camino más simple.

## Reglas de trabajo

- Optimizar por: jugable > correcto > claro > lindo.
- Los números de balance viven en `frontend/src/data/balance.json`, nunca hardcodeados en la lógica.
- Cambios chicos y revisables. Sin refactors "de paso".
- Con cada cambio de lógica de juego, sumar tests unitarios (Vitest).
- Si una decisión cambia, actualizar `DECISIONES_TECNICAS.md` y `PROJECT_CONTEXT.md` en el mismo cambio.

## Backend (cuando exista)

- FastAPI + SQLAlchemy async + Alembic, igual que `~/Desktop/prode_2026/backend`.
- Las compras y la moneda se escriben solo desde el backend, nunca desde el cliente.
- Nada de secretos en el cliente.
