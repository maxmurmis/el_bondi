# El Bondi (con vos a todas partes)

Juego web de **tower defense invertido** con ambientación futbolera argentina y estética de
Clash of Clans. El jugador no pone las torres: acompaña al ómnibus de River Plate, que avanza
solo por las calles de La Boca mientras las defensas de Boca Juniors lo atacan.

El ómnibus tiene un ataque básico débil. Cada defensor derrotado da monedas, y el jugador las
gasta en un mazo de 4 acciones: bajar hinchas del bondi, llamar refuerzos, coimear al comisario,
cortar la luz del barrio y más. Cada acción rinde distinto contra cada tipo de defensor. En las
bifurcaciones, el jugador elige la rama; si no elige, el bondi elige al azar.

El nivel se gana cuando el bondi llega al final de la calle con vida. Cada partida paga
dólares blue, que se gastan en el Taller del bondi: más vida, blindaje, mejor ataque, acciones
más fuertes y acciones nuevas. Los 3 niveles se abren en orden.

**Estado:** Fase 2 (progresión y mejoras, con formas grises). Ver [`docs/plan.md`](docs/plan.md).

## Estructura del repo

```
el_bondi/
├── README.md                    ← este archivo
├── CLAUDE.md                    ← reglas para agentes de IA que trabajan en el repo
├── docs/
│   ├── PROJECT_CONTEXT.md       ← qué es el juego, alcance del MVP, stack
│   ├── plan.md                  ← plan por fases, con estado y progreso
│   ├── DECISIONES.md            ← preguntas abiertas (se borran al responderse)
│   └── DECISIONES_TECNICAS.md   ← decisiones tomadas y reglas del juego
├── referencias/                 ← imágenes de referencia (no se usan en el juego)
│   ├── sprites/                 ← ómnibus, barras, sindicalista
│   └── nivel/                   ← Caminito y la Bombonera, para el level design
└── frontend/                    ← el juego (TypeScript + Vite + Phaser 3)
    ├── index.html
    ├── package.json
    ├── scripts/
    │   └── balance-report.ts    ← `npm run balance`: el bot juega cada ruta de cada nivel
    └── src/
        ├── main.ts              ← arranque de Phaser y atajos de URL (?nivel=N, ?demo)
        ├── data/                ← datos del juego, sin código
        │   ├── balance.json     ← stats de bondi, defensores y acciones; coeficientes
        │   ├── levels.json      ← mapas: nodos, tramos, bifurcaciones y defensores
        │   └── progression.json ← economía entre partidas: pagos, mejoras, desbloqueos
        ├── game/                ← lógica pura, sin Phaser (testeable y determinista)
        │   ├── sim.ts           ← la simulación: movimiento, ataques, acciones, resultado
        │   ├── levels.ts        ← carga y validación de niveles, rutas
        │   ├── balance.ts       ← tipos y validación de balance.json
        │   ├── progression.ts   ← cuenta del jugador: guardado, compras, mejoras, pagos
        │   ├── profiles.ts      ← cuentas de referencia para balancear (nuevo, medio, máximo)
        │   ├── autoplay.ts      ← bots para balancear y simulación de campaña completa
        │   ├── iso.ts           ← proyección isométrica
        │   ├── rng.ts           ← azar con semilla
        │   └── *.test.ts        ← tests de Vitest
        └── scenes/              ← dibujo e input con Phaser
            ├── MenuScene.ts     ← monedero, armado del mazo y selección de nivel
            ├── ShopScene.ts     ← Taller del bondi: mejoras y desbloqueos
            ├── GameScene.ts     ← la partida: mapa, HUD, mazo, flechas, cobro al final
            ├── store.ts         ← la cuenta en memoria y en localStorage
            ├── ui.ts            ← botones y formato de plata
            └── theme.ts         ← colores y formas provisorias (los sprites llegan en la Fase 3)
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
- `http://localhost:5173/?nivel=3&demo` hace jugar al bot.
- `http://localhost:5173/?reset` borra la cuenta guardada.
- `http://localhost:5173/?plata=2000` suma US$ 2.000 (cada vez que se recarga la página con ese parámetro).

Controles en la partida: `1`–`4` usan las acciones del mazo · click en una flecha elige la rama ·
`D` modo debug (rangos) · `F` velocidad x2 · `P` pausa · `R` reiniciar · `Esc` menú.

## Comandos

| Comando (en `frontend/`) | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Tests de Vitest (lógica, niveles y curva de dificultad) |
| `npm run lint` | ESLint |
| `npm run build` | Chequeo de tipos + build de producción en `dist/` |
| `npm run balance` | Reporte de balance: el bot en cada ruta de cada nivel, con cuentas nueva, media y al máximo, y la campaña simulada |

## Stack

- Cliente: TypeScript + Vite + Phaser 3, solo desktop web, hosteado en Vercel.
- Backend (Fase 4): FastAPI en Cloud Run + Supabase Postgres, login con Google.

## Nota sobre marcas

El juego es una parodia: no usa escudos, sponsors ni caras de personas reales. Las imágenes de
`referencias/` son material de inspiración y no se publican dentro del juego.
