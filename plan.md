# Plan MVP — Superclásico TD

## Resumen

Construir un juego web jugable de un nivel: el ómnibus de River atraviesa una calle de La Boca
bajo el ataque de 4 tipos de defensores, y entre partidas compra mejoras. Primero se valida que
el juego es divertido con formas geométricas. Después se suman los sprites.

Principio rector: **jugable antes que lindo**. Un tower defense se balancea con números, y los
números se prueban con cuadrados de colores.

## Estado

| Fase | Estado | Progreso |
|---|---|---|
| 0. Decisiones y setup | en curso | 20 % |
| 1. Prototipo gris (core loop) | pendiente | 0 % |
| 2. Progresión y mejoras | pendiente | 0 % |
| 3. Arte y sonido | pendiente | 0 % |
| 4. Backend y deploy | pendiente | 0 % |
| 5. Pulido y playtest | pendiente | 0 % |

## Fase 0 — Decisiones y setup

- Cerrar las decisiones bloqueantes de `DECISIONES.md` (D1 a D6).
- Crear el repo git, el scaffold Vite + Phaser + TypeScript y el lint.
- Escribir `DECISIONES_TECNICAS.md` con lo que se decidió.

## Fase 1 — Prototipo gris (el core loop)

Objetivo: una partida completa de 2–3 minutos, con rectángulos en vez de sprites.

- Camino: una polilínea en una grilla isométrica. El ómnibus la sigue.
- Control del ómnibus según D2 (velocidad, frenar, carril).
- Defensores fijos al costado del camino, con rango, cadencia, daño y vida.
- Armas del ómnibus que disparan solas al defensor más cercano (o según D3).
- Vida del ómnibus, condición de victoria y de derrota.
- Datos de balance en **un archivo JSON** (`data/balance.json`), no en el código. Así se ajusta
  el juego sin tocar lógica.
- Modo debug: mostrar rangos, vida y DPS en pantalla.

Criterio de salida: 3 personas juegan 5 partidas cada una y quieren jugar una más.

## Fase 2 — Progresión y mejoras

- Moneda por partida (por distancia recorrida y por defensores eliminados).
- Tienda entre partidas: armas nuevas y niveles de cada arma.
- Matriz de efectividad arma × defensor (propuesta inicial, se ajusta en playtest):

| Arma del ómnibus | Fuerte contra | Idea |
|---|---|---|
| Cañón de papel picado | Barras (grupo) | Daño en área |
| Bengalas | Líder con escopeta | Daño alto a un objetivo |
| Megáfono con cantito | Musicalizador | Anula el buff del bombo |
| Abogado en el techo | Sindicalista | Corta el frenado |
| Chapa blindada | — | Pasiva: más vida |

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

- Supabase Auth (Google o anónimo con upgrade, ver D9).
- Tablas: `players`, `player_upgrades`, `runs` (resultado de cada partida).
- La compra de mejoras pasa por una función del servidor (Edge Function o RPC con
  `SECURITY DEFINER`), nunca por un `UPDATE` directo del cliente. RLS activada en todas las tablas.
- Validación mínima anti-trampa: el servidor recalcula la moneda de una partida con límites
  razonables (tiempo mínimo, recompensa máxima por nivel).
- Cliente estático en GCP (bucket + CDN) o Vercel. CI con GitHub Actions.

## Fase 5 — Pulido y playtest

- Tutorial de 30 segundos.
- Mobile: controles táctiles y layout horizontal.
- Ajuste fino del balance con los datos de `runs`.

## Fuera de alcance del MVP

- Más de un nivel o más de un vehículo.
- Multijugador o modo en el que otro jugador arma las defensas.
- Compras con dinero real.
- App nativa.

## Riesgos

- **Propiedad intelectual**: escudos, nombres de clubes, sponsors y la cara de personas reales
  (la referencia del sindicalista es una persona pública). Un juego público con eso puede
  recibir un reclamo. Ver D5.
- **Arte inconsistente**: los sprites de IA varían entre generaciones. Se mitiga con un estilo
  fijado temprano y una hoja de estilo por personaje.
- **Balance**: un TD invertido es menos conocido que uno clásico. Se mitiga con la Fase 1 gris.
