# Decisiones técnicas y reglas del juego

Este documento registra las decisiones vigentes. Cuando haya duda entre este archivo y el
código, manda el código y este documento se actualiza en el mismo cambio.

Las preguntas todavía abiertas están en [`DECISIONES.md`](DECISIONES.md).

## Base del MVP

- Nombre (D14, provisorio): **El Bondi (con vos a todas partes)**.
- Vehículo: el ómnibus del equipo del jugador. El jugador elige su nombre y sus dos colores
  (2026-10-20). Por defecto es rojo y blanco.
- Niveles: 3, todos en La Boca con el ómnibus del jugador. Cada nivel suma defensores nuevos y
  más difíciles, y un camino más largo y más intrincado.
- Defensores: barra brava, líder de la barra, sindicalista, musicalizador y balconero (D19).
- Victoria: el ómnibus llega al final con vida. Derrota: la vida llega a 0.
- Duración de una partida: 2–3 minutos (D4).

## Mecánica central (D2, D3)

- **El jugador no controla el ómnibus.** El ómnibus avanza solo por el camino.
- **Bifurcaciones**: el camino puede abrirse en dos o más ramas. El jugador elige la rama
  mientras el ómnibus se acerca, con un click en la flecha de la rama. Si no eligió al llegar a
  la bifurcación, el ómnibus elige al azar con la misma probabilidad para cada rama. Elegir no
  cuesta monedas. Todas las ramas llegan a la misma salida.
- **Ataque básico gratis (D15)**: el ómnibus tiene un ataque automático débil, que alcanza para
  derrotar a los primeros barras. Es la única fuente de las primeras monedas.
- El resto del juego es comprar **acciones** con monedas.
- **Moneda**: el jugador gana monedas por cada enemigo derrotado.
- **Acciones**: el jugador elige la acción; el juego la ejecuta. Algunas acciones arrojan
  objetos o disparan, pero el jugador no apunta.
- **Mazo de 4 (D17)**: antes de salir, el jugador elige 4 acciones de las desbloqueadas.
- **Costo + recarga (D18)**: cada acción cuesta monedas y, después de usarla, tiene un tiempo
  de recarga.
- **Progresión entre partidas (D16)**: se mejoran las dos cosas. Las acciones se desbloquean y
  suben de nivel (más efecto, menos costo). El ómnibus sube vida, blindaje y su ataque básico.
- **Coeficiente de efectividad**: cada acción tiene un coeficiente contra cada tipo de
  defensor. La tabla vive en `frontend/src/data/balance.json`.

Cómo resuelve cada acción (campo `kind` en `balance.json`):

| kind | Efecto |
|---|---|
| `area_damage` | Daño a todos los defensores en el radio del bondi: poder × coeficiente |
| `single_damage` | Daño al defensor del radio donde rinde más |
| `area_stun` | Aturde a todos en el radio: duración = poder × coeficiente (ms) |
| `single_stun` | Aturde al defensor más peligroso del radio |

Catálogo inicial de acciones (lista de Max; nombres y efectos se ajustan en playtest):

| Acción | Tipo | Idea de efecto |
|---|---|---|
| Bajar unidades propias del ómnibus | Unidades | Hinchas de River que pelean cuerpo a cuerpo |
| Llamar unidades exteriores | Unidades | Refuerzos que entran por una calle lateral |
| Llamar al presidente de la FIFA | Escritorio | Anula o "sanciona" defensores en un área |
| Coimear al comisario | Escritorio | Neutraliza al defensor más fuerte por un tiempo |
| Cortar la luz del barrio | Área | Todos los defensores pierden precisión o cadencia |
| Jugador famoso haciendo jueguitos | Distracción | Los defensores cercanos dejan de atacar un rato |

## Defensores vivos (Fase 2b)

- Un defensor arranca **oculto**: no ataca, no se puede apuntar y no se dibuja. Aparece cuando
  el bondi llega a `revealTiles` de su lugar. El jugador los va descubriendo.
- Ya visible, se mueve dentro de un círculo de radio `leashTiles` alrededor de su lugar:
  persigue al bondi cuando pasa cerca y deambula al azar cuando no. Aturdido, no se mueve.
- Los tres valores están por tipo en `balance.json`: `speedTilesPerSec`, `leashTiles` y
  `revealTiles`.

## Acciones: animación y efecto

- Cada acción tiene `delayMs` en `balance.json`: el tiempo entre usarla y que haga efecto.
  Los objetivos se fijan al usarla. Si un objetivo muere antes, se saltea.
- La animación de cada acción (`frontend/src/scenes/actionFx.ts`) llega justo a ese tiempo.
  No hay texto con el nombre de la acción: se entiende por la animación.
- Cada animación usa los sprites `fx_*` de `assetSpecs.ts` si existen (hincha, camioneta,
  martillo, sobre, comisario, crack, pelota) y una forma si faltan. Al usar cualquier acción,
  su ícono del mazo salta sobre el bondi.
- Al ganar un nivel aparece confeti con los colores de River y un cartel con una frase icónica
  al azar de `frontend/src/data/frases.json`.

## Pantallas y flujo

```
menú ─┬─ Jugar ─────▶ equipo y barrio ─▶ mazo ─▶ mapa del barrio ─┬─▶ partida ─▶ fin ─▶ mapa
      │                                                   └─▶ taller ─▶ mapa
      ├─ Opciones ──▶ volumen · música on/off
      └─ Logros ────▶ (por definir, D21)
```

- Pantalla «equipo y barrio» (2026-10-20). A la izquierda, «Elegí los colores de tu equipo»: el
  nombre (hasta 14 letras) y dos colores de una paleta de 12, en `frontend/src/data/equipo.json`.
  El color 1 pinta lo rojo del bondi y el color 2 lo blanco, también las camisetas de los
  hinchas. En el centro, el bondi con esos colores. Arriba y abajo, «Elegí el barrio a
  infiltrar»: cartel de LEDs con el destino y un boleto con las 4 paradas (La Boca, River,
  Arroyito, Avellaneda, en `frontend/src/data/barrios.json`). Solo La Boca está abierta.
- El equipo se guarda aparte de la cuenta, en la clave `el_bondi_equipo` del navegador. El
  bondi del equipo se usa en el mapa, en la partida, en las animaciones y en el confeti.
- Fondos de menú: un conjunto en `frontend/src/data/fondos.json` (hoy solo `fondo_menu`). El
  juego elige uno al azar una vez por sesión y lo usa en el menú y en «Jugar». Para sumar uno:
  su PNG en `assetSpecs.ts` y su clave en el JSON.
- Opciones se guarda aparte de la cuenta, en la clave `el_bondi_settings` del navegador.
- Música: cumbia sintetizada con Web Audio (`frontend/src/audio/cumbia.ts`), a 96 BPM, en loop.
  Los navegadores solo dejan sonar audio después de un click o una tecla: arranca ahí.

## Arte (Fase 3)

- `frontend/src/assetSpecs.ts` es el contrato: nombre, tamaño, transparencia y tamaño en
  pantalla de cada imagen. Los archivos van en `frontend/src/assets/`.
- Si un archivo falta, el juego dibuja la forma provisoria. Si existe, lo usa. No hace falta
  tocar código para sumar arte.
- La pantalla de juego no tiene vacío: el suelo cubre todo el mundo, no solo la grilla. Fuera
  de la grilla hay vereda, calles laterales cada 8 tiles y manzanas de casas.
- Las casas ocupan un lote de 2×2 tiles, dejan una vereda entre ellas y la calle, y se
  espejan para que la puerta mire a la calle. Su arte está en proyección 2:1 exacta.
- El bondi tiene dos sprites (hacia abajo-derecha y hacia arriba-derecha) y el juego los espeja
  para las otras dos direcciones. Los defensores tienen uno y se espejan para mirar al bondi.

## Progresión (Fase 2)

Los números viven en `frontend/src/data/progression.json`.

- Todo es en **pesos** ($). En la partida, la plata del «bolsillo» paga las acciones y no se
  guarda. Entre partidas, los «ahorros» pagan el taller. (Hasta el 2026-10-19 los ahorros eran
  dólares blue; la cuenta guardada se migra sola.)
- Pago al terminar: lo ganado en la partida × 1 si gana, × 0,5 si pierde. La primera victoria
  de cada nivel suma un bonus único.
- Taller del bondi: vida (+15 %/nivel), blindaje (−6 % de daño/nivel) y ataque básico
  (+20 %/nivel), 5 niveles cada una. Las acciones suben hasta nivel 5: +15 % de efecto,
  −6 % de costo y −5 % de recarga por nivel.
- Acciones de arranque: bajar hinchas, refuerzos, jueguitos y coimear al comisario. Cortar la
  luz y el presidente de la FIFA se desbloquean pagando.
- Los niveles se abren en orden.
- Guardado: localStorage, clave `el_bondi_progress`, con versión. Pasa al backend en la Fase 4.

## Arquitectura del cliente

- `frontend/src/game/`: lógica pura en TypeScript, sin Phaser. Determinista con semilla.
  Se testea con Vitest y se balancea con un bot (`npm run balance`).
- `frontend/src/scenes/`: escenas de Phaser que leen el estado y lo dibujan.
- `frontend/src/audio/`: música generada por código.
- `frontend/src/data/`: `balance.json` (números), `levels.json` (mapas) y `progression.json`
  (economía y mejoras). Los tres se validan por test.
- Las mejoras no tocan la simulación: `applyUpgrades(balance, progress)` devuelve un balance
  modificado y la partida arranca con ese balance.
- La dificultad de un nivel sale sobre todo de sus defensores y su camino. Los multiplicadores
  `difficulty.hpMultiplier` y `damageMultiplier` son ajuste fino.

## Arte y tono (D5–D8)

- **Parodia reconocible**: colores y guiños claros, sin escudos, sin sponsors y sin caras
  reales identificables.
- **Estilo aprobado (2026-10-20)**: pixel art arcade 2D, perspectiva isométrica 2:1,
  proporciones adultas y paleta contenida. Caminito comparte lenguaje visual en el nivel y
  en el mapa; referencias de fondos: Los Simpsons Arcade y Street Fighter. Simplicidad
  retro de NES/PS1, sin personajes cúbicos ni cabezones. Render con nearest-neighbor.
- **Micro**: rojo y blanco, dos vistas con seis hinchas de pie sobre el techo y banderas.
- **Pack de arte**: 25 PNG completos en `frontend/src/assets/`, incluidos los pesos del
  contrato vigente. Hoja aprobada: `docs/arte/estilo-pixel-arcade-v1.png`.
- **Producción**: IA de imágenes + limpieza manual.
- **Tono**: humor apto para todo público, con referencias populares a Cha Cha Cha, Diego
  Capusotto, Tres Acordes, Marcelo Tinelli y Sin Codificar. Las referencias van por frases,
  personajes y situaciones parodiadas, no por la cara de la persona real (consistente con D5).

## Plataforma e infraestructura (D1, D9–D11, D13)

- **Plataforma**: solo desktop web.
- **Cliente**: TypeScript + Vite + Phaser 3, hosteado en **Vercel**.
- **Backend**: **FastAPI en Cloud Run** (mismo molde que el Prode). Es la fuente de verdad del
  progreso, las monedas y la validación de partidas.
- **DB**: Supabase Postgres. El backend accede por SQLAlchemy; no se usa RLS como capa de
  autorización.
- **Auth**: login con Google obligatorio. El backend emite su propio JWT, como en el Prode.
- **Monetización**: ninguna en el MVP.
