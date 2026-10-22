# El Bondi (con vos a todas partes) — Contexto del proyecto

## Qué es

Un juego web de **tower defense invertido**. El jugador no pone las torres: maneja el vehículo que
avanza por un camino mientras las torres lo atacan. La estética es pixel art arcade de los 90: vista isométrica 2:1, personajes de proporciones
adultas, píxeles nítidos y colores contenidos. Caminito toma la composición urbana de fondos
de Los Simpsons Arcade y Street Fighter, con simplicidad retro y humor de cancha.

La ambientación es el fútbol argentino.

## El MVP

- **Vehículo**: el ómnibus de River Plate (referencia: `../referencias/sprites/omnibus-river.png`).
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
