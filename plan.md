# Plan MVP — El Bondi (con vos a todas partes)

## Resumen

Construir un juego web jugable de un nivel: el ómnibus de River atraviesa una calle de La Boca
bajo el ataque de 4 tipos de defensores, y entre partidas compra mejoras. Primero se valida que
el juego es divertido con formas geométricas. Después se suman los sprites.

Principio rector: **jugable antes que lindo**. Un tower defense se balancea con números, y los
números se prueban con cuadrados de colores.

## Estado

| Fase | Estado | Progreso |
|---|---|---|
| 0. Decisiones y setup | hecha (2026-10-19) | 100 % |
| 1. Prototipo gris (core loop) | pendiente | 0 % |
| 2. Progresión y mejoras | pendiente | 0 % |
| 3. Arte y sonido | pendiente | 0 % |
| 4. Backend y deploy | pendiente | 0 % |
| 5. Pulido y playtest | pendiente | 0 % |

## Fase 0 — Decisiones y setup

- Decisiones D1–D11, D13 y D15–D18 cerradas el 2026-10-19 (ver `DECISIONES_TECNICAS.md`).
- ✅ Repo git, scaffold Vite + Phaser 3 + TypeScript en `frontend/`, ESLint y Vitest.
- ✅ `frontend/src/data/balance.json` con stats, acciones y coeficientes, validado por test.
- ✅ `DECISIONES_TECNICAS.md` con lo que se decidió.

## Fase 1 — Prototipo gris (el core loop)

Objetivo: una partida completa de 2–3 minutos, con rectángulos en vez de sprites.

- Camino: un grafo de tramos en una grilla isométrica, no una polilínea única. El ómnibus lo sigue.
- Bifurcaciones: el jugador elige la dirección mientras el ómnibus se acerca. Si no eligió al
  llegar, el ómnibus elige al azar. Todas las ramas terminan en la misma salida.
- El nivel del MVP tiene al menos 1 bifurcación, con defensores distintos en cada rama.
- El ómnibus avanza solo. El jugador no lo maneja.
- Defensores fijos al costado del camino, con rango, cadencia, daño y vida.
- Barra de acciones: el jugador compra una acción con monedas y el juego la ejecuta.
- Ataque básico gratis del ómnibus y monedas por enemigo derrotado.
- Mazo de 4 acciones, cada una con costo y recarga.
- Coeficiente de efectividad acción × defensor.
- Vida del ómnibus, condición de victoria y de derrota.
- Datos de balance en **un archivo JSON** (`frontend/src/data/balance.json`), no en el código. Así se ajusta
  el juego sin tocar lógica.
- Modo debug: mostrar rangos, vida y DPS en pantalla.

Criterio de salida: 3 personas juegan 5 partidas cada una y quieren jugar una más.

## Fase 2 — Progresión y mejoras

- Progresión entre partidas: desbloquear y subir de nivel acciones, y mejorar el ómnibus
  (vida, blindaje, ataque básico).
- Pantalla de armado del mazo de 4.
- Coeficientes iniciales acción × defensor (borrador, se ajustan en playtest):

| Acción | Barra | Líder | Sindicalista | Musicalizador |
|---|---:|---:|---:|---:|
| Bajar unidades propias | 1,5 | 0,7 | 0,5 | 1,0 |
| Llamar unidades exteriores | 1,2 | 1,0 | 0,5 | 1,2 |
| Presidente de la FIFA | 0,5 | 0,8 | 1,5 | 1,0 |
| Coimear al comisario | 0,7 | 1,5 | 1,2 | 0,7 |
| Cortar la luz | 1,0 | 1,0 | 0,7 | 1,5 |
| Jueguitos del famoso | 1,3 | 1,0 | 0,5 | 1,2 |

- Persistencia local primero (localStorage). El backend llega en la Fase 4.

## Fase 3 — Arte y sonido

Max no hace 3D. El camino propuesto es **2D con look 2.5D**, igual que el Clash of Clans
original, que usa sprites pre-renderizados:

1. Generar el concept art con IA de imágenes, a partir de `referencias/`.
2. Generar los sprites de cada personaje en 4–8 direcciones y sus frames de animación.
3. Limpiar y empaquetar en un spritesheet (TexturePacker o free-tex-packer).
4. Tiles isométricos para la calle, las veredas y las fachadas de Caminito.
5. Sonido: bombo, cantitos, bocina del ómnibus, efectos de impacto (librerías libres o IA).

Alternativa si la IA no da sprites consistentes: comprar un pack isométrico base y
personalizarlo, o contratar un ilustrador por piezas (ver D7).

## Fase 4 — Backend y deploy

- FastAPI en Cloud Run + Supabase Postgres (molde del Prode: SQLAlchemy async, Alembic, JWT propio).
- Login con Google obligatorio.
- Tablas: `users`, `player_actions` (desbloqueos y niveles), `runs` (resultado de cada partida).
- Las compras y las monedas se escriben solo desde el backend, nunca desde el cliente.
- Validación mínima anti-trampa: el servidor recalcula la moneda de una partida con límites
  razonables (tiempo mínimo, recompensa máxima por nivel).
- Cliente estático en Vercel. CI con GitHub Actions.

## Fase 5 — Pulido y playtest

- Tutorial de 30 segundos.
- Ajuste fino del balance con los datos de `runs`.

## Fuera de alcance del MVP

- Más de un nivel o más de un vehículo.
- Multijugador o modo en el que otro jugador arma las defensas.
- Compras con dinero real.
- App nativa y versión mobile.

## Riesgos

- **Propiedad intelectual**: decidido parodia (D5). El riesgo vuelve si un sprite generado por
  IA sale parecido a una persona real (Tapia, Tinelli, Capusotto): revisar cada personaje.
- **Arte inconsistente**: los sprites de IA varían entre generaciones. Se mitiga con un estilo
  fijado temprano y una hoja de estilo por personaje.
- **Balance**: un TD invertido es menos conocido que uno clásico. Se mitiga con la Fase 1 gris.
