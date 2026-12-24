---
name: nuevo-feature
description: Lleva un feature de El Bondi desde el pedido hasta el push, con un mockup aprobado antes de programar y una confirmación antes de pushear. Usar cuando alguien pide agregar o cambiar algo del juego ("quiero que...", "agreguemos...", "nuevo feature", /nuevo-feature).
---

# Nuevo feature

Hay dos frenos obligatorios: el dev aprueba el mockup antes de que escribas código, y confirma
antes de que pushees. En cada freno, preguntá, terminá el turno y esperá la respuesta. El pedido
inicial no cuenta como aprobación de ninguno de los dos.

El dev puede no saber programar. Explicale qué va a cambiar en el juego, no en el código.

## 1. Recibir la instrucción

- El pedido viene junto con el comando. Si no vino, preguntá qué quiere agregar o cambiar.
- Leé los documentos que pide `CLAUDE.md`. Si el pedido depende de una pregunta abierta de
  `docs/DECISIONES.md`, preguntá. No asumas la respuesta.
- Repetí el pedido en una o dos oraciones. Si algo cambia el resultado y no está claro, preguntalo
  ahora, con tres preguntas como máximo.

## 2. Mostrar un mockup

- Si el cambio se ve en pantalla: hacé un HTML simple, con los colores y el estilo del juego.
  Guardalo fuera del repo, en una carpeta temporal, y mostráselo o decile cómo abrirlo.
- Si el cambio no se ve (balance, reglas): mostrá una tabla de antes y después, o un ejemplo de
  una partida paso a paso.
- Aclará qué partes del mockup son provisorias.
- Preguntá: «¿Lo hago así o cambiamos algo?». Si pide cambios, corregí el mockup y volvé a
  preguntar.

**Freno: no toques archivos del repo hasta que el dev apruebe el mockup.**

## 3. Programar

- Corré `git status`. Si hay cambios sin commitear que no son de este feature, no los toques, no
  los descartes y no los incluyas. Preguntá cómo seguir si estorban.
- Traé lo último con `git fetch origin` y creá la rama desde ahí:
  `git switch --no-track -c feature/<nombre-corto> origin/develop`.
- Implementá solo lo aprobado y seguí las reglas de `CLAUDE.md` (tests, `data/`, imágenes, docs).
- En `frontend/`, corré `npm run lint`, `npm test` y `npm run build`. Si tocaste `data/`, corré
  también `npm run balance`. Si algo falla, arreglalo. No cambies un test solo para que pase.
- Decile al dev cómo probarlo: `npm run dev` y qué mirar en el juego.

## 4. Pedir confirmación para pushear

Mostrale al dev:

- qué cambió en el juego, en pocas líneas
- qué archivos van en el commit
- el resultado de lint, tests y build, con las fallas si las hay
- la rama y el mensaje del commit

Preguntá: «¿Lo pusheo?».

**Freno: no pushees sin un sí explícito a esta pregunta.** «Quedó bien» no alcanza: volvé a
preguntar. Si después del sí cambiás algo, pedí la confirmación de nuevo.

Con el sí:

1. Commiteá solo los archivos del feature, por nombre. No uses `git add .`.
2. Corré `git push -u origin feature/<nombre-corto>`.
3. Pasale el link que imprime GitHub para abrir el pull request. El pull request va a `develop`,
   y GitHub propone `main`: avisale que cambie la rama base.

Nunca pushees a `main` ni a `develop`, no uses `--force` y no hagas el merge.
Si el push falla por permisos, no busques otra vía: el dev le tiene que pedir acceso a Max.
