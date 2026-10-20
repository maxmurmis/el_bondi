# Fase 3 — Prompts para pedirle el arte a ChatGPT

Esta guía sirve para que ChatGPT genere todas las imágenes del juego **listas para usar**:
con el nombre, el tamaño y la transparencia que el juego espera. Vos copiás los prompts en
orden, descargás los archivos y los copiás en `frontend/src/assets/`. El juego los toma solo,
sin tocar código.

## Cómo se usa

1. Abrí **una sola conversación nueva** en ChatGPT, con un modelo que genere imágenes y que
   pueda correr Python (ChatGPT Plus alcanza). Todo va en la misma conversación: así ChatGPT
   mantiene el estilo entre imagen e imagen.
2. Pegá el **Prompt 0**. Fija las reglas para todo lo que sigue.
3. Pegá el **Prompt 1**: la hoja de estilo. Si no te gusta, pedí otra hasta que te guste.
   **Todo lo demás copia esa hoja**, así que es la decisión más importante.
4. Pegá los prompts 2 a 9, de a uno. Después de cada uno, revisá la imagen. Si algo no te
   gusta, pedí un cambio concreto («los ojos más grandes», «menos detalle en la ropa»).
5. Al final, pegá el **Prompt 10**: ChatGPT arma un `.zip` con todo en carpetas.
6. Descomprimí el zip dentro de `frontend/src/assets/` y corré, en `frontend/`:

   ```bash
   npm run assets
   ```

   El comando dice qué archivos están bien, cuáles faltan y cuáles tienen el tamaño o la
   transparencia mal. Con `npm run dev` ves el juego con el arte nuevo.

No hace falta generar todo de una vez. Cada archivo que falta se dibuja con la forma
provisoria de hoy.

## Lo que el juego necesita (resumen)

| Archivo | Tamaño | Fondo | Para qué |
|---|---|---|---|
| `ui/logo.png` | 1200×400 | transparente | Logo del menú |
| `ui/fondo_menu.png` | 1280×720 | opaco | Fondo del menú principal |
| `ui/mapa_barrio.png` | 1280×720 | opaco | Mapa de La Boca para elegir nivel |
| `ui/pesos.png` | 128×128 | transparente | Ícono de la plata |
| `bondi/bondi_se.png` | 768×576 | transparente | El bondi yendo hacia abajo a la derecha |
| `bondi/bondi_ne.png` | 768×576 | transparente | El bondi yendo hacia arriba a la derecha |
| `defensores/<tipo>.png` × 5 | 512×512 | transparente | barra, lider, sindicalista, musicalizador, balconero |
| `escenario/suelo_1.png`, `suelo_2.png`, `calle.png` | 256×128 | transparente | Baldosas isométricas |
| `escenario/casa_1.png`, `casa_2.png`, `casa_3.png` | 512×640 | transparente | Casas de Caminito |
| `escenario/farol.png` | 256×512 | transparente | Farol |
| `escenario/bombonera.png` | 1024×768 | transparente | El estadio del nivel 3 |
| `acciones/<acción>.png` × 6 | 256×256 | transparente | Íconos del mazo |

La lista completa y vigente vive en `frontend/src/assetSpecs.ts`. Si cambia, se actualiza esta guía.

---

## Prompt 0 — Reglas para toda la conversación

```
Vas a ser el artista de un videojuego web llamado "El Bondi (con vos a todas partes)".
Es un tower defense invertido con estética parecida a Clash of Clans: 2.5D isométrico,
personajes cabezones y caricaturescos, colores saturados, contornos limpios, sombras suaves,
look de juego mobile pulido. Ambientación: el barrio de La Boca, Buenos Aires, fútbol argentino.
Un ómnibus rojo y blanco atraviesa el barrio y los hinchas del barrio (de azul y amarillo) lo
atacan con humor de cancha.

Te voy a pedir imágenes de a una. Para CADA imagen, seguí estas reglas sin excepción:

1. Estilo: siempre el mismo de la hoja de estilo que vamos a aprobar en el próximo mensaje.
2. Humor apto para todo público. Nada de sangre, armas reales ni violencia realista.
3. Es una PARODIA: nada de escudos de clubes, logos, marcas, sponsors, ni texto de marcas
   reales. Ningún personaje puede parecerse a una persona real identificable.
4. Perspectiva isométrica 2:1 (la del Clash of Clans), cámara desde arriba a 3/4,
   salvo que te pida otra cosa.
5. Después de generar la imagen, usá tu herramienta de Python para dejarla EXACTAMENTE así:
   a. Si te pido fondo transparente: quitá el fondo por completo (canal alfa real, sin
      halos blancos ni bordes sucios). Guardá como PNG RGBA.
   b. Recortá el espacio vacío y después ubicá el dibujo dentro del lienzo final con el
      tamaño exacto que te pido, en píxeles. Sin deformar: escalá manteniendo la proporción.
   c. Si es un personaje, una casa o un objeto: que toque el borde de abajo del lienzo con
      un margen del 3 %, centrado en horizontal (el juego lo "para" en el piso desde abajo
      al centro). Margen arriba y a los costados de al menos 3 %.
   d. Guardá con el nombre y la carpeta exactos que te pido, por ejemplo
      "defensores/barra.png".
   e. Mostrame la imagen final y confirmame: nombre, ancho × alto, y si tiene transparencia.
6. Guardá todos los archivos finales en una carpeta "assets" dentro de tu entorno, con las
   subcarpetas que te indique, porque al final te voy a pedir un .zip con todo.

Si una regla no se puede cumplir, decímelo antes de seguir. Respondé "Listo" si entendiste.
```

## Prompt 1 — Hoja de estilo (la referencia de todo)

```
Generá una HOJA DE ESTILO del juego (concept art sheet), en formato horizontal 1536×1024,
fondo claro liso. Debe mostrar, en el estilo final del juego:

- El ómnibus protagonista: un micro de larga distancia de dos pisos, rojo con una banda
  diagonal blanca que cruza el lateral, vidrios celestes, ruedas negras grandes, estilo
  caricatura chunky (proporciones un poco achatadas y redondeadas, como un vehículo de
  Clash of Clans). En el lateral dice "EL BONDI" en letras blancas. Sin logos ni escudos.
- Un hincha local de ejemplo: cabezón, camiseta a rayas horizontales azul y amarilla,
  expresión exagerada.
- Una casa de chapa de colores de Caminito (rojo, amarillo, verde, celeste), con balcón.
- Una muestra de la paleta de colores del juego.

Todo en vista isométrica 3/4, iluminación desde arriba a la izquierda, contorno oscuro fino,
sombras suaves, colores saturados. Esta imagen es la referencia: todas las imágenes que te
pida después tienen que verse del mismo juego.
No hace falta procesarla con Python ni guardarla en la carpeta assets.
```

## Prompt 2 — El bondi (dos ángulos)

```
Usando EXACTAMENTE el ómnibus de la hoja de estilo, generá dos imágenes por separado.

Imagen A — "bondi/bondi_se.png": el ómnibus en vista isométrica, avanzando hacia ABAJO A LA
DERECHA de la pantalla (vemos el frente y el lateral izquierdo del micro). Fondo transparente.
Lienzo final 768×576 px.

Imagen B — "bondi/bondi_ne.png": el MISMO ómnibus, avanzando hacia ARRIBA A LA DERECHA de la
pantalla (vemos la parte de atrás y el lateral izquierdo). Mismo tamaño en pantalla, misma
paleta, mismo nivel de detalle. Fondo transparente. Lienzo final 768×576 px.

En las dos: una sombra suave y ovalada debajo de las ruedas, que sea parte de la imagen.
Nada de fondo ni piso. Aplicá las reglas del Prompt 0.
```

Nota para vos: el juego espeja estas dos imágenes para las otras dos direcciones.

## Prompt 3 — Los cinco defensores

Pegalos de a uno. Todos llevan la misma introducción:

```
Personaje del juego, mismo estilo que la hoja de estilo. De cuerpo entero, parado, en vista
isométrica 3/4 mirando hacia ABAJO A LA DERECHA de la pantalla. Cabezón (la cabeza ocupa
cerca de un tercio de la altura), proporciones de Clash of Clans, expresión exagerada y
graciosa. Sombra ovalada suave debajo de los pies, como parte de la imagen. Fondo
transparente. Lienzo final 512×512 px, con los pies tocando el margen de abajo.
Nombre del archivo: <ARCHIVO>.
Descripción: <DESCRIPCIÓN>
```

Reemplazá `<ARCHIVO>` y `<DESCRIPCIÓN>` con cada fila:

| `<ARCHIVO>` | `<DESCRIPCIÓN>` |
|---|---|
| `defensores/barra.png` | Barra brava, el soldado raso. Flaco, camiseta a rayas horizontales azul y amarilla sin escudo ni sponsor, bermuda, gorro de lana, puño en alto, gritando. Lleva una bengala de humo azul en la otra mano. |
| `defensores/lider.png` | Líder de la barra. Gordo grandote, musculoso, musculosa azul con una franja amarilla horizontal, cadena dorada, anteojos de sol. Carga una escopeta de cotillón enorme, de colores, que tira papel picado (claramente de juguete). |
| `defensores/sindicalista.png` | Sindicalista. Hombre de mediana edad, robusto, traje azul oscuro, corbata amarilla, pelo canoso peinado para atrás, sonrisa de político. Sostiene una carpeta con papeles y un sello. Personaje genérico: que NO se parezca a ninguna persona real. |
| `defensores/musicalizador.png` | Musicalizador de la hinchada. Gordo, sin remera, panza al aire pintada de azul y amarillo, vincha. Toca un bombo enorme azul y amarillo con dos mazas, con cara de éxtasis. |
| `defensores/balconero.png` | Balconero: un vecino en un balcón chico de hierro forjado de Caminito (se ve el balcón entero, con la baranda y un pedazo de pared de chapa celeste detrás). Camiseta azul y amarilla, rulero en la cabeza, a punto de tirar una maceta con malvones. |

## Prompt 4 — Baldosas del piso

```
Vamos a hacer tres baldosas de piso. Para que encastren perfecto, hacelo así:

1. Generá una textura CUADRADA vista desde arriba (cenital, no isométrica), sin bordes ni
   sombras de borde, que se pueda repetir sin costura (seamless), en el estilo del juego.
2. Con Python, convertila en un rombo isométrico: rotala 45 grados y achatala al 50 % de alto,
   para que quede un rombo 2:1 que ocupe EXACTO un lienzo de 256×128 px. Las cuatro esquinas
   fuera del rombo, transparentes. Las puntas del rombo tocan el centro de cada borde del lienzo.

Hacé estas tres:
- "escenario/suelo_1.png": vereda de baldosas grises claras con algo de tierra y pasto entre
  las juntas.
- "escenario/suelo_2.png": la misma vereda, con una variación (una baldosa rota, una hoja,
  una mancha), para cortar la repetición.
- "escenario/calle.png": calle de adoquines grises oscuros, gastados.
Las tres con la misma iluminación y la misma paleta.
```

## Prompt 5 — Casas, farol y estadio

```
Edificios del escenario, mismo estilo de la hoja, vista isométrica 2:1. Cada edificio ocupa
la superficie de UNA baldosa (el rombo de la base de 256×128 escalado al ancho del lienzo) y
crece hacia arriba. La base del edificio toca el borde de abajo del lienzo. Fondo transparente.

- "escenario/casa_1.png" (512×640): casa de chapa acanalada de Caminito, dos pisos, frente rojo
  y lateral amarillo, ventanas con postigos verdes, techo de chapa.
- "escenario/casa_2.png" (512×640): otra casa de chapa, frente celeste y lateral verde, un piso
  y medio, con una enredadera y una bandera azul y amarilla colgada del balcón.
- "escenario/casa_3.png" (512×640): conventillo de dos pisos con balcones de hierro, frente
  naranja y lateral violeta, ropa colgada.
- "escenario/farol.png" (256×512): farol de hierro negro antiguo de Buenos Aires, tres faroles
  con luz amarilla cálida.
- "escenario/bombonera.png" (1024×768): estadio de fútbol estilizado tipo "caja de bombones",
  azul y amarillo, con una tribuna recta muy alta de un lado. Parodia: sin escudos, sin
  nombres, sin sponsors. Visto en isométrico desde afuera, como un edificio gigante del barrio.
```

## Prompt 6 — Íconos de las acciones

```
Seis íconos para los botones de acciones del juego. Estilo de ícono de Clash of Clans:
un objeto o personaje grande y legible, con contorno grueso, sobre un fondo de "medalla"
redonda de color, con brillo. Que se entiendan a 44 px de alto. Fondo transparente fuera de la
medalla. Lienzo final 256×256 px cada uno.

- "acciones/bajar_hinchas.png": hinchas de rojo y blanco bajando a los saltos por la puerta de
  un micro. Medalla roja.
- "acciones/refuerzos.png": una camioneta llena de hinchas de rojo y blanco que llega derrapando.
  Medalla roja oscura.
- "acciones/presidente_fifa.png": un señor de traje, genérico (que no se parezca a nadie real),
  golpeando un mazo de juez sobre un escritorio con papeles. Medalla dorada.
- "acciones/coimear_comisario.png": una mano pasando un sobre con billetes a una gorra de
  policía genérica (sin insignias reales). Medalla verde.
- "acciones/cortar_luz.png": un poste de luz con un cable cortado y una chispa, y una
  lamparita apagada. Medalla azul oscura.
- "acciones/jueguitos.png": una pelota de fútbol clásica haciendo jueguitos sobre un botín,
  con estrellitas alrededor. Medalla celeste.
```

## Prompt 7 — Ícono de la plata

```
"ui/pesos.png" (128×128, fondo transparente): un fajo chico de billetes de pesos argentinos
caricaturescos, de colores, atados con una gomita, con un brillo. Estilo de ícono de moneda de
Clash of Clans. Sin caras de personas reales ni diseños de billetes reales: en el centro de
cada billete va un micro rojo chiquito y el signo $.
```

## Prompt 8 — Logo

```
"ui/logo.png" (1200×400, fondo transparente): el logo del juego. Arriba, en grande, "El Bondi"
con letras gruesas tipo Clash of Clans: blancas, con contorno rojo grueso y sombra, un poco
inclinadas, con energía. Abajo, más chico, "con vos a todas partes" en cursiva amarilla con
contorno oscuro. Al costado de la palabra "Bondi", el ómnibus de la hoja de estilo, chico,
saliendo del logo. Sin escudos ni marcas.
```

## Prompt 9 — Fondo del menú y mapa del barrio

```
Dos ilustraciones de pantalla completa, OPACAS (sin transparencia), lienzo final exacto
1280×720 px. Si la generás en 1536×1024, recortá con Python al centro y escalá a 1280×720.

A) "ui/fondo_menu.png": la calle de Caminito de día, con las casas de chapa de colores a los
costados, cielo celeste con alguna nube, un poco desenfocada. El CENTRO de la imagen
(una columna de 400 px de ancho en el medio, de arriba a abajo) tiene que quedar despejado y
tranquilo, porque ahí van el logo y los botones del menú.

B) "ui/mapa_barrio.png": un mapa ilustrado del barrio de La Boca visto desde arriba en
isométrico, tipo mapa de campaña de Clash of Clans, de día. Debe tener:
- El Riachuelo cruzando toda la parte de abajo de la imagen, con un puente de hierro antiguo
  a la izquierda.
- Manzanas de casas de chapa de colores en todo el resto.
- El estadio azul y amarillo (el mismo de "bombonera.png") arriba a la derecha.
- Un camino de tierra o una calle clara que una tres lugares despejados, sin edificios encima:
  · lugar 1 (Caminito): en x=250, y=520 aproximadamente;
  · lugar 2 (una calle del barrio): en x=640, y=390;
  · lugar 3 (la puerta del estadio): en x=1010, y=235.
  Esos tres lugares tienen que ser una plazoleta o una esquina libre de unos 120 px de diámetro,
  porque el juego dibuja ahí los botones de cada nivel.
- La franja de abajo (los últimos 110 px) y la de arriba (los primeros 60 px) más simples,
  porque el juego pone ahí barras de información.
Sin textos, sin nombres de calles, sin escudos.
```

Nota para vos: si los tres lugares del mapa quedan corridos, no regeneres la imagen. Pasame
las coordenadas nuevas y yo muevo los botones en `frontend/src/data/levels.json` (campo `map`).

## Prompt 10 — Entrega

```
Armá un archivo "assets.zip" con la carpeta "assets" y sus subcarpetas (ui, bondi, defensores,
escenario, acciones), con todos los archivos finales que generamos. Antes de darme el link,
listá cada archivo con su tamaño en píxeles y si tiene transparencia, y avisame si falta alguno
de esta lista:

ui/logo.png 1200×400 · ui/fondo_menu.png 1280×720 · ui/mapa_barrio.png 1280×720 ·
ui/pesos.png 128×128 · bondi/bondi_se.png 768×576 · bondi/bondi_ne.png 768×576 ·
defensores/barra.png, lider.png, sindicalista.png, musicalizador.png, balconero.png 512×512 ·
escenario/suelo_1.png, suelo_2.png, calle.png 256×128 · escenario/casa_1.png, casa_2.png,
casa_3.png 512×640 · escenario/farol.png 256×512 · escenario/bombonera.png 1024×768 ·
acciones/bajar_hinchas.png, refuerzos.png, presidente_fifa.png, coimear_comisario.png,
cortar_luz.png, jueguitos.png 256×256.
```

---

## Música (no la hace ChatGPT)

ChatGPT no genera música. Hoy el juego toca una cumbia sintetizada en el navegador
(`frontend/src/audio/cumbia.ts`). Para un tema de verdad, usá un generador de música como
Suno o Udio con este prompt:

```
Instrumental cumbia villera argentina, alegre y pegadiza, 96 BPM, para videojuego.
Güira, timbales, bajo saltarín, teclado con sonido de acordeón haciendo la melodía principal.
Sin voces. Que pueda repetirse en loop sin corte. Duración 1:30.
```

Después de descargarlo, pasámelo y lo integro con su loop y el control de volumen de Opciones.

## Animaciones

No hace falta pedirle animaciones a ChatGPT. El juego anima los sprites quietos: los
defensores saltan cuando aparecen, rebotan al caminar y se tiñen cuando están aturdidos, y el
bondi se sacude con cada golpe. Si después queremos animaciones cuadro por cuadro, se hacen en
una segunda pasada.
