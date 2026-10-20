# Decisiones abiertas

Las preguntas están ordenadas por cuánto bloquean. Cada una trae una recomendación. Cuando Max
responde una, la respuesta pasa a `DECISIONES_TECNICAS.md` y la pregunta se borra de acá.

## Bloquean la Fase 1 (prototipo gris)

### D1. ¿Dónde se juega?

- **A. Web, desktop y mobile (recomendado).** Un link, sin instalar nada. Phaser corre en los dos.
- B. Solo desktop web. Más simple, pero pierde el uso casual del celular.
- C. App nativa. Más trabajo de distribución, no suma nada al MVP.

### D2. ¿Cuánto controla el jugador el ómnibus?

Esta es la decisión de diseño más importante: define si el juego es de estrategia o de reflejos.

- **A. Control de ritmo (recomendado).** El ómnibus avanza solo. El jugador acelera, frena y
  elige cuándo activar cada arma especial. Es simple y da decisiones reales.
- B. Control total. El jugador maneja el ómnibus, cambia de carril y esquiva. Es más arcade y
  más difícil de balancear.
- C. Sin control durante la partida. El jugador solo prepara el ómnibus antes de salir, y
  después mira. Es el formato más parecido al ataque de Clash of Clans, pero puede aburrir.

### D3. ¿Cómo disparan las armas?

- **A. Automáticas + 1 o 2 habilidades con recarga que activa el jugador (recomendado).**
- B. Todas automáticas.
- C. El jugador apunta cada disparo.

### D4. ¿Cuánto dura una partida?

- **A. 2–3 minutos (recomendado).** Corto para mobile y para jugar varias seguidas.
- B. 5–8 minutos, con oleadas o tramos.

## Bloquean la Fase 3 (arte) y la publicación

### D5. ¿Marcas y caras reales, o parodia?

Escudos, nombres de clubes, sponsors (Andesmar, Adidas) y la cara de una persona pública tienen
dueño. Para uso privado no hay problema. Para un juego público, un reclamo puede bajarlo.

- **A. Parodia reconocible (recomendado).** Colores y guiños claros (rojo y blanco contra azul
  y oro, "la Bombonera" estilizada), sin escudos, sin sponsors y sin caras reales. El
  sindicalista es un personaje genérico, no una persona identificable.
- B. Todo real. Más gracioso, con riesgo legal y de baja en las tiendas o el hosting.
- C. Real solo en una versión privada para amigos, y parodia en la pública.

### D6. ¿Qué estilo de arte?

- **A. 2D isométrico con sprites pre-renderizados, como el Clash of Clans original (recomendado).**
  Se puede generar con IA y no exige saber 3D.
- B. 3D real (Three.js o Babylon). Se ve más moderno, pero exige modelar y animar en 3D.
- C. 2D de costado (side-scroller). Es lo más fácil de producir, pero se aleja de Clash of Clans.

### D7. ¿Quién hace el arte?

- **A. IA de imágenes + limpieza (recomendado para el MVP).** Barato y rápido. Puede dar
  resultados inconsistentes entre personajes.
- B. Ilustrador freelance por piezas. Más caro y más lento, pero el resultado es consistente.
- C. Pack de assets comprado + personalización. Barato, pero el estilo no es propio.

### D8. ¿Qué tono?

- **A. Humor de cancha, apto para todo público (recomendado).** Papel picado, cantitos,
  caricatura. Sin armas de fuego realistas ni sangre.
- B. Más zarpado, para un público adulto. Limita dónde se puede publicar y promocionar.

Nota: la "escopeta" del líder de la barra puede ser una escopeta de cotillón, de papel picado o
de agua sin perder el chiste.

## Bloquean la Fase 4 (backend)

### D9. ¿Hace falta cuenta?

- **A. Jugar sin cuenta, y cuenta opcional para guardar el progreso (recomendado).** Supabase
  tiene login anónimo con upgrade a Google después.
- B. Login con Google obligatorio desde el inicio, como en el Prode.
- C. Sin cuenta. Todo en el navegador. No hay ranking ni progreso entre dispositivos.

### D10. ¿Dónde se hostea el cliente?

- **A. Vercel (recomendado).** Es lo mismo que el Prode y el deploy es inmediato.
- B. GCP: Cloud Storage + Cloud CDN. Todo queda en GCP, con más setup.
- C. Cloud Run sirviendo los estáticos. No suma nada para un sitio estático.

### D11. ¿Hay backend propio, además de Supabase?

- **A. No: Supabase + Edge Functions alcanza para el MVP (recomendado).**
- B. FastAPI en Cloud Run, como el Prode. Tiene sentido si después hay ranking global o
  validación pesada de partidas.

## No bloquean todavía

### D12. ¿Qué viene después del MVP?

- Más niveles con el mismo ómnibus (otro barrio, otra cancha).
- El modo al revés: Boca entra al Monumental.
- Otros clubes y otros vehículos.
- Multijugador asíncrono: un jugador arma las defensas de su barrio y otro las ataca, como en
  Clash of Clans.

### D13. ¿Monetización?

- **A. Ninguna en el MVP (recomendado).**
- B. Donaciones o cosméticos más adelante.

### D14. ¿Nombre del juego?

Nombre de trabajo: **Superclásico TD**. Otras ideas: "Bondi a La Boca", "Llegar a la Bombonera",
"Micro Millonario".
