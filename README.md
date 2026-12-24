# El Bondi (con vos a todas partes)

Juego web de **tower defense invertido** con ambientación futbolera argentina y estética pixel art arcade de los 90. El jugador no pone las torres: acompaña al ómnibus de su equipo (elige el nombre y los colores), que avanza
solo por las calles de La Boca mientras las defensas de Boca Juniors lo atacan.

Los defensores no se ven de antemano: aparecen a medida que el bondi avanza y se mueven
dentro de su zona. El ómnibus tiene un ataque básico débil. Cada defensor derrotado da monedas, y el jugador las
gasta en un mazo de 4 acciones: bajar hinchas del bondi, llamar refuerzos, coimear al comisario,
cortar la luz del barrio y más. Cada acción rinde distinto contra cada tipo de defensor. En las
bifurcaciones, el jugador elige la rama; si no elige, el bondi elige al azar.

Los niveles 1–3 se ganan al llegar al final de la calle con vida; el nivel 4 se gana al derrotar al Gorilón. Cada partida paga
pesos, que se ahorran y se gastan en el Taller del bondi: más vida, blindaje, mejor ataque, acciones
más fuertes y acciones nuevas. Los 4 niveles se abren en orden; el cuarto es una boss fight.

**Estado:** Fase 3 (arte). El juego está completo con formas provisorias; los prompts para
generar el arte con ChatGPT están en [`docs/arte/PROMPTS_GPT.md`](docs/arte/PROMPTS_GPT.md).
Plan y estado: [`docs/plan.md`](docs/plan.md).

## Estructura del repo

```
el_bondi/
├── README.md                    ← este archivo
├── CLAUDE.md                    ← reglas para agentes de IA que trabajan en el repo
├── AGENTS.md                    ← apunta a CLAUDE.md, para ChatGPT (Codex)
├── .claude/skills/
│   └── nuevo-feature/           ← `/nuevo-feature`: pedido, mockup, código y push con confirmación
├── .agents/skills/              ← la misma skill para ChatGPT: apunta a la de `.claude/`
├── docs/
│   ├── PROJECT_CONTEXT.md       ← qué es el juego, alcance del MVP, stack
│   ├── plan.md                  ← plan por fases, con estado y progreso
│   ├── DECISIONES.md            ← preguntas abiertas (se borran al responderse)
│   ├── DECISIONES_TECNICAS.md   ← decisiones tomadas, reglas del juego y flujo de pantallas
│   └── arte/
│       └── PROMPTS_GPT.md       ← prompts para generar todo el arte con ChatGPT
├── referencias/                 ← imágenes de referencia (no se usan en el juego)
│   ├── sprites/                 ← ómnibus, barras, sindicalista
│   └── nivel/                   ← Caminito y la Bombonera, para el level design
└── frontend/                    ← el juego (TypeScript + Vite + Phaser 3)
    ├── index.html
    ├── package.json
    ├── scripts/
    │   ├── balance-report.ts    ← `npm run balance`: el bot juega cada ruta de cada nivel
    │   └── check-assets.ts      ← `npm run assets`: qué imágenes faltan o están mal
    └── src/
        ├── main.ts              ← arranque de Phaser y lista de escenas
        ├── assetSpecs.ts        ← contrato del arte: cada imagen con nombre, tamaño y uso
        ├── assets.ts            ← carga las imágenes que existan
        ├── assets/              ← acá van los PNG del arte (ver docs/arte/PROMPTS_GPT.md)
        ├── audio/
        │   ├── cumbia.ts        ← el reproductor: cumbia sintetizada con Web Audio
        │   └── songs.ts         ← las 4 canciones originales (lista de reproducción)
        ├── data/                ← datos del juego, sin código
        │   ├── balance.json     ← stats de bondi, defensores y acciones; coeficientes
        │   ├── levels.json      ← mapas: nodos, tramos, bifurcaciones y defensores
        │   ├── progression.json ← economía entre partidas: pagos, mejoras, desbloqueos
        │   ├── frases.json      ← frases icónicas que aparecen al ganar un nivel
        │   ├── barrios.json     ← barrios para elegir: club local, colores, abierto o no
        │   └── equipo.json      ← equipo del jugador: nombre por defecto y paleta de colores
        ├── game/                ← lógica pura, sin Phaser (testeable y determinista)
        │   ├── sim.ts           ← la simulación: movimiento, ataques, acciones, resultado
        │   ├── levels.ts        ← carga y validación de niveles, rutas
        │   ├── balance.ts       ← tipos y validación de balance.json
        │   ├── progression.ts   ← cuenta del jugador: guardado, compras, mejoras, pagos
        │   ├── profiles.ts      ← cuentas de referencia para balancear (nuevo, medio, máximo)
        │   ├── autoplay.ts      ← bots para balancear y simulación de campaña completa
        │   ├── settings.ts      ← opciones del jugador: volumen y música
        │   ├── frases.ts        ← frases del cartel de victoria (datos en data/frases.json)
        │   ├── barrios.ts       ← barrios para elegir (datos en data/barrios.json)
        │   ├── team.ts          ← equipo del jugador: nombre y colores, guardado aparte
        │   ├── decor.ts         ← casas en lotes de 2×2, faroles y calles laterales fuera de la grilla
        │   ├── iso.ts           ← proyección isométrica
        │   ├── rng.ts           ← azar con semilla
        │   └── *.test.ts        ← tests de Vitest
        └── scenes/              ← dibujo e input con Phaser
            ├── PreloadScene.ts  ← carga el arte, aplica opciones y atajos de URL
            ├── MainMenuScene.ts ← menú: Jugar · Opciones · Logros
            ├── PlayScene.ts     ← Jugar: Nueva partida · Cargar partida (bloqueada)
            ├── IntroScene.ts    ← texto de historia al arrancar una partida nueva
            ├── BarrioScene.ts   ← elegir colores y nombre del equipo, y el barrio a infiltrar
            ├── teamPaint.ts     ← pinta el bondi y los hinchas con los colores del equipo
            ├── DeckScene.ts     ← armado del mazo
            ├── MapScene.ts      ← mapa del barrio: elegir nivel, ir al taller
            ├── ShopScene.ts     ← Taller del bondi: mejoras y desbloqueos
            ├── GameScene.ts     ← la partida: calle, defensores, HUD, mazo, cobro y festejo al final
            ├── actionFx.ts      ← la animación de cada acción
            ├── OptionsScene.ts  ← volumen, música y siguiente canción
            ├── AchievementsScene.ts ← logros (por definir)
            ├── store.ts         ← cuenta y opciones, en memoria y en localStorage
            ├── draw.ts          ← sprite si existe, forma provisoria si no
            ├── ui.ts            ← botones y formato de plata
            └── theme.ts         ← colores, profundidades y formas provisorias
```

En la Fase 4 se suma `backend/` (FastAPI en Cloud Run + Supabase Postgres).

## Cómo jugar en local

Requiere Node 22.

```bash
cd frontend
npm install
npm run dev        # abre http://localhost:5173
```

Atajos de URL para desarrollo:
- `http://localhost:5173/?nivel=2` entra directo al nivel 2.
- `http://localhost:5173/?escena=map` abre una pantalla (`menu`, `deck`, `map`, `shop`, `options`, `achievements`).
- `http://localhost:5173/?nivel=3&demo` hace jugar al bot.
- `http://localhost:5173/?reset` borra la cuenta guardada.
- `http://localhost:5173/?plata=2000` suma $ 2.000 (cada vez que se recarga la página con ese parámetro).

Controles en la partida: `1`–`4` usan las acciones del mazo · click en una flecha elige la rama ·
`D` modo debug (rangos) · `F` velocidad x2 · `P` pausa · `R` reiniciar · `Esc` mapa.
En el mapa: flechas o click para elegir nivel · `Enter` arranca · `T` taller · `M` mazo.

## Comandos

| Comando (en `frontend/`) | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests de Vitest (lógica, niveles y curva de dificultad) |
| `npm run lint` | ESLint |
| `npm run build` | Chequeo de tipos + build de producción en `dist/` |
| `npm run assets` | Revisa las imágenes de `src/assets/` contra el contrato: faltantes, tamaños, transparencia |
| `npm run balance` | Reporte de balance: el bot en cada ruta de cada nivel, con cuentas nueva, media y al máximo, y la campaña simulada |

## Ramas

| Rama | Para qué |
|---|---|
| `develop` | Todos los cambios. Se trabaja acá (o en ramas que salen de acá y vuelven por PR). |
| `main` | Lo que se deploya. Solo recibe merges desde `develop`, cuando una versión está probada. |

Para publicar una versión: PR de `develop` a `main` y merge.

## Stack

- Cliente: TypeScript + Vite + Phaser 3, solo desktop web, hosteado en Vercel.
- Backend (Fase 4): FastAPI en Cloud Run + Supabase Postgres, login con Google.

## Nota sobre marcas

El juego es una parodia: no usa escudos, sponsors ni caras de personas reales. Las imágenes de
`referencias/` son material de inspiración y no se publican dentro del juego.


## Nivel 4: El Gorilón

Boss fight en la Bombonera, desbloqueada al ganar el nivel 3. Usar `?nivel=4` para probarla directamente. Avanzar: →/D; retroceder: ←/A; frenar: Espacio. Ataque básico automático; 1–4 usan el mazo; P pausa; R reinicia; Esc vuelve al mapa. Ganás al derrotar al boss, sin destino ni límite de vueltas. Parámetros en `frontend/src/data/boss.json`.

## Actualización de combate y barrio (2026-10-20)

36/72/108 enemigos por nivel; 4000 de vida base. Refuerzos: $45, 14 s de recarga, 65 de potencia y máximo 4 blancos. Barrio con 20 piezas de 1×1, 1×2 y 2×2, con reglas de esquina. Tres variantes por defensor, cinco poses para barra y sindicalista, micro animado, llamada AFA y faroles sensibles al corte.

Datos: `scenery.json`, `neighborhood.json`, `animation.json`; lógica: `scenery.ts`, `decor.ts`, `unitVisual.ts`; catálogo: `newAssetSpecs.ts`. Validación y mediciones en [docs/BALANCE_2026-10-20.md](docs/BALANCE_2026-10-20.md).
