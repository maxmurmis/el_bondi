# Plan MVP — El Bondi (con vos a todas partes)

## Resumen

Construir un juego web jugable de 3 niveles en La Boca: el ómnibus de River atraviesa calles
cada vez más largas e intrincadas bajo el ataque de defensores cada vez más difíciles, y entre
partidas compra mejoras. Primero se valida que
el juego es divertido con formas geométricas. Después se suman los sprites.

Principio rector: **jugable antes que lindo**. Un tower defense se balancea con números, y los
números se prueban con cuadrados de colores.

## Estado

| Fase | Estado | Progreso |
|---|---|---|
| 0. Decisiones y setup | hecha (2026-10-19) | 100 % |
| 1. Prototipo gris (core loop) | hecha (2026-10-19), Max la jugó | 100 % |
| 2. Progresión y mejoras | código hecho (2026-10-19), falta playtest | 90 % |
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
- 3 niveles. Cada uno suma defensores nuevos, es más largo y tiene más bifurcaciones:

| Nivel | Defensores nuevos | Defensores | Rutas | Largo |
|---|---|---:|---:|---:|
| 1 · Caminito | barra, líder | 11 | 2 | 35 tiles |
| 2 · Del Valle Iberlucea | sindicalista, musicalizador | 22 | 4 | 51 tiles |
| 3 · La Bombonera | balconero (D19) | 31 | 12 | 57–65 tiles |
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

Hecho el 2026-10-19:
- ✅ Simulación pura en `frontend/src/game/sim.ts` (sin Phaser), con 39 tests.
- ✅ Niveles en `frontend/src/data/levels.json`, validados por test (grafo, tramos rectos,
  defensores fuera del camino, curva de dificultad).
- ✅ Bot de balance (`npm run balance`): juega cada ruta de cada nivel sin acciones y con
  acciones. Los tests de `autoplay.test.ts` fallan si un cambio rompe la curva.
- ✅ Menú con armado del mazo y selección de nivel. Partida con HUD, mazo, flechas de
  bifurcación, modo debug, x2 y pausa.
- ✅ Max la jugó y le gustó. Playtest con más personas: pendiente.

## Fase 2 — Progresión y mejoras

Objetivo: que haya un motivo para volver a jugar. Entre partidas, el jugador cobra y mejora.

- ✅ Monedero entre partidas en **dólares blue** (US$). Ganar paga lo ganado en la partida;
  perder paga la mitad. La primera victoria de cada nivel paga un bonus único.
- ✅ Taller del bondi: 3 mejoras del bondi (vida, blindaje, ataque básico; 5 niveles cada una)
  y niveles de acciones (hasta nivel 5: más efecto, menos costo, menos recarga).
- ✅ 4 acciones de arranque; cortar la luz y el presidente de la FIFA se desbloquean en el taller.
- ✅ Niveles en orden: el nivel N se abre al ganar el N−1.
- ✅ Guardado local (localStorage), tolerante a datos corruptos o bloqueados.
- ✅ Todo en datos: `frontend/src/data/progression.json`.
- ✅ Balance medido con perfiles de cuenta (nuevo, medio, máximo) y con una campaña simulada:
  el bot pasa el nivel 1 en la partida 1, el 2 cerca de la 4 y el 3 cerca de la 14. Un humano
  que elige bien las ramas tendría que tardar menos. Lo cuidan los tests de `autoplay.test.ts`.
- ⏳ Playtest: ¿la campaña se siente corta, larga o justa?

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

- Más de 3 niveles o más de un vehículo.
- Multijugador o modo en el que otro jugador arma las defensas.
- Compras con dinero real.
- App nativa y versión mobile.

## Riesgos

- **Propiedad intelectual**: decidido parodia (D5). El riesgo vuelve si un sprite generado por
  IA sale parecido a una persona real (Tapia, Tinelli, Capusotto): revisar cada personaje.
- **Arte inconsistente**: los sprites de IA varían entre generaciones. Se mitiga con un estilo
  fijado temprano y una hoja de estilo por personaje.
- **Balance**: un TD invertido es menos conocido que uno clásico. Se mitiga con la Fase 1 gris.
