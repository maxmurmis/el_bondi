# Decisiones abiertas

Las preguntas están ordenadas por cuánto bloquean. Cuando Max responde una, la respuesta pasa a
`DECISIONES_TECNICAS.md` y la pregunta se borra de acá.

Cerradas el 2026-10-19: D1–D11, D13, D14, D15–D18 y D20 (la plata es en pesos).

## Para el playtest

### D19. ¿Qué defensor nuevo trae el nivel 3?

Agregué un quinto defensor para que el nivel 3 tenga una unidad nueva, como pediste. Es una
propuesta mía:

- **A. Balconero (implementado como placeholder).** Tira macetas desde los balcones de
  Caminito. Largo alcance, daño medio. Las acciones de tierra le pegan poco; cortar la luz le
  pega mucho.
- B. Otra idea tuya: se cambia el nombre y los números en `balance.json` sin tocar código.

### D21. ¿Qué logros tiene el juego?

La pantalla existe y dice «Próximamente». Ideas para elegir:

- Por hazaña: ganar un nivel sin usar acciones, ganar con más del 90 % de vida, derribar a
  todos los defensores de un nivel.
- Por colección: desbloquear todas las acciones, llevar el bondi al máximo.
- Por humor: «Con vos a todas partes» (ganar los 3 niveles), «Coima récord» (coimear 50 veces).

¿Dan premio (pesos) o son solo medallas?

### D22. ¿Qué frases de Capusotto van en el cartel de victoria?

Hoy el cartel tiene frases futboleras que conozco bien. No cargué frases de Capusotto porque no
quiero atribuirle una frase que no sea textual. Pasame las que quieras (frase + personaje) y las
sumo a `frontend/src/data/frases.json`. Conviene que sean cortas: el cartel aguanta 2 líneas.

## No bloquean todavía

### D12. ¿Qué viene después del MVP?

- Más niveles con el mismo ómnibus (otro barrio, otra cancha).
- El modo al revés: Boca entra al Monumental.
- Otros clubes y otros vehículos.
- Multijugador asíncrono: un jugador arma las defensas de su barrio y otro las ataca.
