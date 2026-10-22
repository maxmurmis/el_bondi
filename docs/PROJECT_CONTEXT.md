# El Bondi (con vos a todas partes) — Contexto del proyecto

## Qué es

Un juego web de **tower defense invertido**. El jugador no pone las torres: maneja el vehículo que
avanza por un camino mientras las torres lo atacan. La estética es pixel art arcade de los 90: vista isométrica 2:1, personajes de proporciones
adultas, píxeles nítidos y colores contenidos. Caminito toma la composición urbana de fondos
de Los Simpsons Arcade y Street Fighter, con simplicidad retro y humor de cancha.

La ambientación es el fútbol argentino.

## El MVP

- **Vehículo**: el ómnibus del equipo del jugador, con el nombre y los dos colores que elige
  (por defecto rojo y blanco; referencia: `../referencias/sprites/omnibus-river.png`).
- **Niveles**: 4, todos en La Boca (referencias: `referencias/nivel/`). Cada nivel suma
  defensores nuevos y más difíciles, y un camino más largo y con más bifurcaciones:
  1. Caminito · 2. Del Valle Iberlucea · 3. La Bombonera · 4. El Gorilón (boss fight).
- **Defensores de Boca** (las "torres"):

| Defensor | Rol de juego | Referencia |
|---|---|---|
| Barra brava | Soldado raso: barato, numeroso, daño bajo a corta distancia | `sprites/barras-boca.png` |
| Líder de la barra | Gordo con escopeta: mucho daño, lento, poca vida extra | `sprites/barras-boca.png` |
| Sindicalista | Hombre trajeado: no ataca directo, frena o "bloquea" el ómnibus (piquete, papeleo) | `sprites/sindicalista.png` |
| Musicalizador | Gordo con bombo: potencia el daño de los defensores cercanos | — |
| Balconero (nivel 3, propuesta D19) | Tira macetas desde los balcones: largo alcance | `nivel/caminito-fachadas.png` |

- **Victoria**: niveles 1–3, llegar al final con vida > 0; nivel 4, derrotar al Gorilón.
- **Derrota**: la vida del ómnibus llega a 0.
- **Mecánica**: el ómnibus avanza solo y tiene un ataque básico débil. El jugador gana monedas por cada enemigo
  derrotado y las gasta en acciones (bajar hinchas del bondi, coimear al comisario, cortar la
  luz…). Cada acción tiene un coeficiente de efectividad contra cada tipo de defensor.

## Para quién y por qué

Proyecto personal de Max. Max sabe de backend e infraestructura, no de diseño de juegos ni de
arte 3D. Por eso el plan evita el modelado 3D: los assets son sprites 2D con look 2.5D.

## Stack (decidido, ver `DECISIONES_TECNICAS.md`)

- Cliente: TypeScript + Vite + **Phaser 3**, solo desktop web, hosteado en **Vercel**.
- Backend: **FastAPI en Cloud Run**, con **Supabase Postgres**. Molde del Prode.
- Auth: login con Google obligatorio, JWT propio del backend.
- Lógica de juego: corre en el cliente. El backend guarda progreso y valida monedas y compras.

## Documentos

- [`plan.md`](plan.md): plan por fases del MVP.
- [`DECISIONES.md`](DECISIONES.md): preguntas abiertas para Max, ordenadas por cuánto bloquean.
- [`DECISIONES_TECNICAS.md`](DECISIONES_TECNICAS.md): decisiones ya tomadas.
- [`../referencias/`](../referencias/): imágenes de referencia para sprites y level design.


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

## Taller y QTE — 2026-10-21

- El Taller separa mejoras fijas ilimitadas de mejoras de habilidades. Las cartas son propiedad permanente; se eligen en Armá tu mazo y se cobran por uso en partida.
- Refuerzos y Bajar hinchas escalan de manera directa con el nivel de Ataque; sus mejoras propias reducen costo y recarga. Las demás especiales también mejoran su efecto.
- La calle suma Trapito, Cordón policial y Loco del palo; sus reglas viven en `data/balance.json` y sus posiciones reutilizan lotes legales definidos por `data/encounters.json`.
- Dos interrupciones de habilidad manual agregan presión: el Gordo Ventilador y el Móvil del Canal. Cada derrota o escape muestra su escena breve picture-in-picture.

Catálogo y prompts: `docs/arte/PROMPTS_GPT.md`. Validación: `docs/BALANCE_2026-10-20.md`.

## Reparaciones de jugabilidad y lectura visual — 2026-10-22

- Una cuenta nueva recibe equipados Bajar hinchas, Refuerzos, Jueguitos y Coimear al comisario. Guardados vacíos recuperan este mazo sin perder ahorros. Las cartas y la selección del mazo se conservan al terminar cualquier ronda.
- El Taller tiene únicamente Bondi y Mejorar especiales. Los niveles especiales son permanentes (1–5), con precios, efecto, costo y recarga definidos en `data/progression.json`. Sólo se mejoran habilidades que ya se poseen.
- Pasiva seleccionable en campaña y boss: Disparar (por defecto), Reparar o Acelerar. El bondi siempre dispara: con Reparar o Acelerar el disparo pierde daño a cambio de vida por segundo o velocidad. Los números viven en `data/interaction.json` (`passive`). Si la pasiva apagara el disparo, las defensas no morirían y los cortes de calle frenarían el bondi para siempre.
- Ventilador con hoja de cuatro poses y clicks detectados en coordenadas de pantalla, contador visible y empuje persistente; 8 impactos ganan el evento. Pausa detiene su reloj.
- Jueguitos usa cuatro poses de futbolista, pelota animada aparte y sprites de los blancos. Gorilón usa poses nuevas sin pared incrustada y la fachada de la arena como oclusión real.
- La salida tiene un pórtico a cuadros y señal en el borde de pantalla. Los balconeros son inmóviles, con casa y balcón alineados, y tiran macetas desde su altura real.

## Propiedad de cartas y armado del mazo — corrección de Max, 2026-10-22

Se elimina la carga gratuita y el vencimiento por ronda. Las cuatro básicas siempre están disponibles; Cortar luz ($250) y Presidente AFA ($400) se compran una única vez desde su ficha en Armá tu mazo. Se eligen cuatro cartas de la colección propia sin pasar por el Taller. Cada uso sigue costando monedas dentro de la partida. El Taller queda exclusivamente para mejoras del bondi y habilidades. Guardado v2: migra cartas, niveles, selección, ahorros y niveles ganados de v1 sin revocar desbloqueos existentes.
