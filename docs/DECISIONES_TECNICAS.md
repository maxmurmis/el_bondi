# Decisiones técnicas y reglas del juego

Este documento registra las decisiones vigentes. Cuando haya duda entre este archivo y el
código, manda el código y este documento se actualiza en el mismo cambio.

Las preguntas todavía abiertas están en [`DECISIONES.md`](DECISIONES.md).

## Base del MVP

- Nombre (D14, provisorio): **El Bondi (con vos a todas partes)**.
- Vehículo: el ómnibus del equipo del jugador. El jugador elige su nombre y sus dos colores
  (2026-10-20). Por defecto es rojo y blanco.
- Niveles: 4, todos en La Boca con el ómnibus del jugador. Cada nivel suma defensores nuevos y
  más difíciles, y un camino más largo y más intrincado.
- Defensores: barra brava, líder de la barra, sindicalista, musicalizador y balconero (D19).
- Victoria: llegar al final con vida (niveles 1–3) o derrotar al boss (nivel 4). Derrota: la vida llega a 0.
- Duración de una partida: 2–3 minutos (D4).

## Mecánica central (D2, D3)

- **Niveles 1–3:** el ómnibus avanza solo por el camino. **Nivel 4:** el jugador puede avanzar, retroceder o frenar en el circuito de la Bombonera.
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
| Llamar al presidente de la AFA | Escritorio | Anula o "sanciona" defensores en un área |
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
menú ─┬─ Jugar ─▶ nueva partida ─▶ intro ─▶ barrio ─▶ mazo ─▶ mapa del barrio ─┬─▶ partida ─▶ fin ─▶ mapa
      │                                                                        └─▶ taller ─▶ mapa
      │  (Cargar partida: bloqueada por ahora)
      ├─ Opciones ──▶ volumen · música on/off · siguiente canción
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
- Música: cumbia sintetizada con Web Audio (`frontend/src/audio/cumbia.ts`). Hay 4 canciones
  originales en `audio/songs.ts`, de 90 a 102 BPM. Cada una suena en loop hasta que el jugador
  pasa a la siguiente con ⏭ o la tecla C. No se usan melodías de canciones existentes: se
  componen originales.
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
  luz y el presidente de la AFA se desbloquean pagando.
- Los niveles se abren en orden.
- Guardado: localStorage, clave `el_bondi_progress`, con versión. Pasa al backend en la Fase 4.

## Ajuste de cartas, eventos y calle — 2026-10-21

- Las mejoras fijas del bondi (vida, blindaje y ataque) ya no tienen tope. Cada punto conserva su efecto y cuesta `base × 1,6^nivel`, redondeado a pesos enteros.
- Las acciones pertenecen a la colección permanente del jugador: las cuatro básicas están disponibles desde el inicio y las adicionales se compran una sola vez desde Armá tu mazo. El Taller mejora sus niveles; cada uso en partida se paga desde el bolsillo y conserva recarga.
- **Bajar hinchas** y **Refuerzos** toman exactamente el daño final del atributo Ataque. Su ventaja es alcanzar varios objetivos, no un multiplicador oculto de poder.
- Un Cordón policial cierra la calle, detiene al bondi y bloquea Refuerzos hasta que el jugador lo derriba o usa Coimear al comisario. El Trapito roba una única vez del bolsillo y escapa; el Loco del palo pelea cuerpo a cuerpo.
- Los QTE viven en la escena: Gordo Ventilador se expulsa a clics o hace retroceder dos cuadras; el Móvil del Canal se intercepta trazando su recorrido o demora el bondi y agrega un peaje a las cartas de esa partida.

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


## Nivel 4 · El Gorilón (pedido de Max, 2026-10-20)

Excepción aprobada al MVP de tres niveles: arena de boss alrededor de la Bombonera. Se desbloquea tras ganar el nivel 3 y aparece en el mapa con pin BOSS. No hay salida ni victoria por distancia: solo se gana al derrotar al Gorilón. El jugador elige avanzar/retroceder (flechas o A/D) y frena con Espacio; también hay botones.

Piedrazo puntual y bombazo de bombo amplio, con zona fija y anticipación. Entre ataques queda vulnerable; oculto no recibe daño. Risa, canto sintetizado, escondite y Topo Gigio al derrotar al jugador. Esbirros trepador/cascotero/abanderado; el último potencia la cadencia cercana sin acumular. Mazo, mejoras, pagos y guardado compartidos con la campaña.

Lógica pura en `game/boss.ts`, parámetros en `data/boss.json`, presentación en `scenes/BossScene.ts`, regiones de sprites en `scenes/bossFrames.ts` y efectos sintetizados en `audio/bossAudio.ts`. `?nivel=4` abre la arena y `?nivel=4&demo` activa el bot. Los tests de recorridos conservan sus reglas para niveles 1–3; la arena usa pruebas propias y se incluye en balance/campaña. El balance automático verifica reglas, pero el ajuste fino de diversión requiere playtest humano.

## Combate, barrio y animaciones — 2026-10-20

- Niveles con 36, 72 y 108 defensores, repartidos por todos los tramos. Vida base del bondi: 4000.
- Refuerzos cuesta 45, recarga en 14 s, potencia 65, radio 3,5 y máximo 4 blancos cercanos. Bajar hinchas tiene máximo 3. Sindicalista ralentiza a 65% de velocidad.
- Las mejoras cuestan 1,6 veces el valor anterior (redondeado a múltiplos de 5), para compensar la mayor recaudación sin acelerar demasiado la campaña. Desbloqueos conservan su precio.
- Barrio cubierto sin huecos con catálogo de 20 lotes, esquinas explícitas, pasajes y plazas. No se colocan edificios en calles ni dentro de la zona de movimiento enemiga.
- Tres variantes por enemigo. Barra y sindicalista usan 3 pasos, acción y derrota; el micro usa 3 cuadros por dirección. Las poses dependen del reloj de simulación.
- Presidente de la AFA aparece en una llamada arriba de la pantalla. Se conserva el ID interno `presidente_fifa` para compatibilidad de partidas guardadas.
- Cortar luz registra su centro al lanzar; al impactar apaga faroles del radio durante el efecto. Pausa congela el apagón y los efectos.

Catálogo y prompts: `docs/arte/PROMPTS_GPT.md`. Validación: `docs/BALANCE_2026-10-20.md`.
# Correcciones de flujo y presentación — 2026-10-22

- Mazo inicial definido por `balance.defaultDeck`, equipado gratuitamente en `defaultProgress` y migrado para cuentas iniciales vacías. No se requiere ir al Taller para empezar la primera partida.
- Se restauran mejoras permanentes de especiales (niveles 1–5). Refuerzos/Bajar hinchas mantienen potencia igual al ataque básico y mejoran costo/recarga; otras especiales también suben efecto.
- `game/passive.ts` comparte reglas entre `sim.ts` y `boss.ts`; `scenes/passiveSelector.ts` muestra el selector in-game. Ajustes en `data/interaction.json`.
- `game/fanQte.ts` hace hit-test en espacio de pantalla y mantiene hits/tiempo. La escena dibuja el mismo centro que usa la detección, con feedback de cada impacto. Se desregistran listeners al salir y se restauran relojes al reiniciar.
- Hojas nuevas: Ventilador (4 poses), famoso (4 poses) y Gorilón (6 poses sin pared). El boss se oculta detrás de una copia enmascarada de su propia fachada; recortes explícitos evitan contaminación entre poses.
- Balconero sin persecución/deambulación. Casa pixel art fija detrás, balcón sin bob ni flip, y proyectil de maceta desde su altura. La llegada se dibuja sobre el escenario y lleva indicador de borde cuando está fuera de cámara.
- Atajos solo en desarrollo: `?nivel=1&qte=fan`, `?nivel=1&preview=finish`, `?nivel=3&preview=balcony` para QA visual sin modificar niveles ni progreso.

## Cartas permanentes y responsabilidades de las pantallas — 2026-10-22

Pedido explícito de Max: no hay carga gratis ni cartas de una sola ronda. `Progress.unlockedActions` es la colección permanente y `deck` la selección de cuatro. `defaultProgress` entrega las cuatro básicas; `unlockAction` compra Cortar luz ($250) o Presidente AFA ($400) una vez desde su ficha en Armá tu mazo. `setDeck` valida propiedad y `applyRunResult` conserva cartas y selección. El Taller sólo ofrece mejoras fijas o niveles de habilidades ya propias, sin carga/compra de cartas ni armado de mazo. El mapa redirige al editor de mazo si falta completar la selección.

Guardado v2: acepta v1, conserva todos los desbloqueos y mejoras anteriores y reconoce las viejas `loadedActions` como propiedad. Recupera el mazo básico si el guardado quedó vacío o inválido. Se quitan los campos de carga y su marcador inicial del modelo nuevo. Se conservan los costos por uso dentro de cada partida.
