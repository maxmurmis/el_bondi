# Decisiones técnicas y reglas del juego

Este documento registra las decisiones vigentes. Cuando haya duda entre este archivo y el
código, manda el código y este documento se actualiza en el mismo cambio.

Las preguntas todavía abiertas están en [`DECISIONES.md`](DECISIONES.md).

## Base del MVP

- Nombre (D14, provisorio): **El Bondi (con vos a todas partes)**.
- Vehículo: ómnibus de River Plate.
- Nivel: una calle de La Boca, de punta a punta.
- Defensores: barra brava, líder de la barra, sindicalista y musicalizador.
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

Catálogo inicial de acciones (lista de Max; nombres y efectos se ajustan en playtest):

| Acción | Tipo | Idea de efecto |
|---|---|---|
| Bajar unidades propias del ómnibus | Unidades | Hinchas de River que pelean cuerpo a cuerpo |
| Llamar unidades exteriores | Unidades | Refuerzos que entran por una calle lateral |
| Llamar al presidente de la FIFA | Escritorio | Anula o "sanciona" defensores en un área |
| Coimear al comisario | Escritorio | Neutraliza al defensor más fuerte por un tiempo |
| Cortar la luz del barrio | Área | Todos los defensores pierden precisión o cadencia |
| Jugador famoso haciendo jueguitos | Distracción | Los defensores cercanos dejan de atacar un rato |

## Arte y tono (D5–D8)

- **Parodia reconocible**: colores y guiños claros, sin escudos, sin sponsors y sin caras
  reales identificables.
- **Estilo**: 2D isométrico con sprites pre-renderizados, como el Clash of Clans original.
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
