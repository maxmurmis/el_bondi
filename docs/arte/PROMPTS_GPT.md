# Fase 3 — Prompts y arte pixel arcade

Dirección aprobada por Max el 2026-10-20. Esta versión reemplaza el estilo mobile
caricaturesco anterior. Referencia: [hoja de estilo](estilo-pixel-arcade-v1.png).

## Criterio visual

Pixel art arcade con proporciones adultas, siluetas claras, sombras de pocos tonos y
escalado nearest-neighbor. Caminito conserva fachadas de chapa de colores, balcones y
postigos tanto en las casas del nivel como en el mapa. El micro lleva seis hinchas de pie
sobre el techo en sus dos vistas. No usar cubos, cabezones ni brillo de juguete.

## Archivos y exportación

`frontend/src/assetSpecs.ts` sigue siendo el contrato. Los 25 archivos están integrados
en `frontend/src/assets/`. La moneda vigente es **pesos** (`ui/pesos.png`).

| Archivo | Tamaño | Fondo |
|---|---|---|
| `bondi/bondi_se.png` | 768×576 | Transparente |
| `bondi/bondi_ne.png` | 768×576 | Transparente |
| `defensores/barra.png` | 512×512 | Transparente |
| `defensores/lider.png` | 512×512 | Transparente |
| `defensores/sindicalista.png` | 512×512 | Transparente |
| `defensores/musicalizador.png` | 512×512 | Transparente |
| `defensores/balconero.png` | 512×512 | Transparente |
| `escenario/suelo_1.png` | 256×128 | Transparente |
| `escenario/suelo_2.png` | 256×128 | Transparente |
| `escenario/calle.png` | 256×128 | Transparente |
| `escenario/casa_1.png` | 512×640 | Transparente |
| `escenario/casa_2.png` | 512×640 | Transparente |
| `escenario/casa_3.png` | 512×640 | Transparente |
| `escenario/farol.png` | 256×512 | Transparente |
| `escenario/bombonera.png` | 1024×768 | Transparente |
| `acciones/bajar_hinchas.png` | 256×256 | Transparente |
| `acciones/refuerzos.png` | 256×256 | Transparente |
| `acciones/presidente_fifa.png` | 256×256 | Transparente |
| `acciones/coimear_comisario.png` | 256×256 | Transparente |
| `acciones/cortar_luz.png` | 256×256 | Transparente |
| `acciones/jueguitos.png` | 256×256 | Transparente |
| `ui/pesos.png` | 128×128 | Transparente |
| `ui/logo.png` | 1200×400 | Transparente |
| `ui/fondo_menu.png` | 1280×720 | Opaco |
| `ui/mapa_barrio.png` | 1280×720 | Opaco |
| `ui/fondo_mazo.png` | 1280×720 | Opaco |
| `ui/fondo_taller.png` | 1280×720 | Opaco |

Generación: herramienta integrada ImageGen, una imagen por asset con la hoja aprobada
como referencia. Los dos micros comparten referencia de vehículo. Exportación con
Sharp: recorte por alfa, encaje proporcional con margen, alfa binario para bordes limpios
y escalado nearest-neighbor. Las texturas cenitales se proyectan en rombos exactos 2:1.

El mapa generado ubica sus plazoletas en (324,282), (688,376) y (925,280). Esas
coordenadas están aplicadas a `levels.json`. Las calles ya están dibujadas en el mapa;
las líneas de conexión del placeholder solo se dibujan cuando falta la textura.

Validación: ejecutar `npm run assets` en `frontend/`. La comprobación de exportación
además revisa píxeles transparentes reales, tamaño exacto y contenido no vacío.

## Prompts finales utilizados

## 1. bondi/bondi_se.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. The same elongated RED AND WHITE DOUBLE-DECKER COACH from approved reference. White diagonal stripe, dark cyan windows, three wheel axles. SIX adult-proportioned red-white supporters STANDING ON SOLID ROOF, legs and feet fully visible, two flags. Isometric 2:1, nose DOWN-RIGHT, see front windshield at right and long LEFT side. Complete sprite, dark flat pixel shadow beneath. No text. Requested output 768x576px. REAL TRANSPARENT PNG alpha background, NOT black/white backdrop or fake checkerboard. Full asset safely inside canvas, no clipped flags or roofs, 4% margins, base bottom-centered. Approx logical art resolution128x96 for bus,64x80 for house, enlarged nearest-neighbor.
```

## 2. bondi/bondi_ne.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. Rotate the EXACT same coach and same six standing fans from vehicle reference to point UP-RIGHT. Closest corner is REAR at lower left; see REAR engine grille and taillights, left side recedes to upper right. Nose at upper right. Maintain three axles, white diagonal band, closed roof, six adult fans with feet ON roof, two flags. Isometric 2:1; do not mirror front view. No text. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 768x576. Full object,4% safe margins, feet/base bottom-centered at97%height. Match the ACTUAL axle arrangement in bus reference.
```

## 3. defensores/barra.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE full-body slim adult local football supporter. Navy shirt with gold horizontal chest stripe, plain dark bermuda shorts, navy wool cap, sneakers. Raised fist, shouting naturally; other hand holds small blue smoke flare, smoke compact. Normal adult proportions head 1/7 of body, understated face. Isometric 3/4 facing lower right, feet at bottom, small flat shadow. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512. Full object,4% safe margins, feet/base bottom-centered at97%height. Design as a simple64x64 logical pixel sprite enlarged nearest-neighbor. Anatomy must be adult, small head, long legs, not toy-like. Face features only a few pixels.
```

## 4. defensores/lider.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE full-body stocky muscular adult supporter leader, heavy belly and broad shoulders, navy sleeveless shirt with gold chest stripe, simple gold necklace and black sunglasses. Holding colorful clearly plastic orange/cyan PARTY CONFETTI BLUNDERBUSS with a FEW paper flecks, not realistic weapon. Realistic adult head 1/7 body, isometric lower-right facing, small flat shadow. Simple angular sprite. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512. Full object,4% safe margins, feet/base bottom-centered at97%height. Design as a simple64x64 logical pixel sprite enlarged nearest-neighbor. Anatomy must be adult, small head, long legs, not toy-like. Face features only a few pixels.
```

## 5. defensores/sindicalista.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE full-body stocky middle-aged union organizer. Dark navy suit and gold tie, slicked gray hair, understated wry expression, holding folder of papers and rubber stamp. Generic fictional face not recognizable real person. Normal adult proportions, head 1/7 body. Isometric 3/4 facing lower right, small flat shadow. Economical sprite details. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512. Full object,4% safe margins, feet/base bottom-centered at97%height. Design as a simple64x64 logical pixel sprite enlarged nearest-neighbor. Anatomy must be adult, small head, long legs, not toy-like. Face features only a few pixels.
```

## 6. defensores/musicalizador.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE full-body fat shirtless adult football drummer, belly with a few blue/yellow painted stripes, navy shorts, blue-yellow headband, large blue-and-gold bass drum on strap, two mallets. Joyful but understated expression, beard stubble just a few pixels. Adult proportions head1/7 body, isometric lower-right, small flat feet shadow. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512. Full object,4% safe margins, feet/base bottom-centered at97%height. Design as a simple64x64 logical pixel sprite enlarged nearest-neighbor. Anatomy must be adult, small head, long legs, not toy-like. Face features only a few pixels.
```

## 7. defensores/balconero.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE adult neighbor in blue/yellow shirt and hair rollers on SMALL complete wrought-iron Caminito balcony, holding terracotta pot with red geraniums ready for slapstick mischief. Include whole black iron railing and small pale-cyan corrugated-metal wall rectangle behind; no full house. Realistic adult head proportions, 3/4 view, simple readable pixel sprite. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512. Full object,4% safe margins, feet/base bottom-centered at97%height. Design as a simple64x64 logical pixel sprite enlarged nearest-neighbor. Anatomy must be adult, small head, long legs, not toy-like. Face features only a few pixels.
```

## 8. escenario/suelo_1.png

```text
Use case: stylized-concept. ONE top-down SEAMLESS square material texture for an old-school pixel-art videogame ground tile. LIGHT warm-gray CONCRETE SIDEWALK: exactly TWO rows of TWO large square paving slabs (4 slabs total), narrow gray seams. CRITICAL deliberately FLAT, CLEAN and extremely SIMPLE. Only FOUR matte flat colors for the entire image. NO grain, NO speckles, NO noise, NO small texture, NO dithering, NO grass, NO little chips, NO shiny highlights, NO gradients, NO lighting variation across the tile. Broad flat fills with at most one simple pixel highlight at one stone edge. All edges tile seamlessly. Logical32x32pixel art enlarged nearest-neighbor, visible chunky square pixel grid. Full square source texture1024x1024, opaque, not isometric, no border, no text. Will be displayed on screen as64x32diamond so details must be extremely sparse. Match gray palette of approved reference but much simpler than reference pavement.
```

## 9. escenario/suelo_2.png

```text
Use case: stylized-concept. ONE top-down SEAMLESS square material texture for an old-school pixel-art videogame ground tile. LIGHT warm-gray CONCRETE SIDEWALK: exactly TWO rows of TWO large square paving slabs (4 slabs total), narrow gray seams, one very short simple crack in center of one slab. CRITICAL deliberately FLAT, CLEAN and extremely SIMPLE. Only FOUR matte flat colors for the entire image. NO grain, NO speckles, NO noise, NO small texture, NO dithering, NO grass, NO little chips, NO shiny highlights, NO gradients, NO lighting variation across the tile. Broad flat fills with at most one simple pixel highlight at one stone edge. All edges tile seamlessly. Logical32x32pixel art enlarged nearest-neighbor, visible chunky square pixel grid. Full square source texture1024x1024, opaque, not isometric, no border, no text. Will be displayed on screen as64x32diamond so details must be extremely sparse. Match gray palette of approved reference but much simpler than reference pavement.
```

## 10. escenario/calle.png

```text
Use case: stylized-concept. ONE top-down SEAMLESS square material texture for an old-school pixel-art videogame ground tile. DARK gray worn street COBBLESTONES, just FOUR rows of FOUR broad offset rectangular stones (16 stones total). CRITICAL deliberately FLAT, CLEAN and extremely SIMPLE. Only FOUR matte flat colors for the entire image. NO grain, NO speckles, NO noise, NO small texture, NO dithering, NO grass, NO little chips, NO shiny highlights, NO gradients, NO lighting variation across the tile. Broad flat fills with at most one simple pixel highlight at one stone edge. All edges tile seamlessly. Logical32x32pixel art enlarged nearest-neighbor, visible chunky square pixel grid. Full square source texture1024x1024, opaque, not isometric, no border, no text. Will be displayed on screen as64x32diamond so details must be extremely sparse. Match gray palette of approved reference but much simpler than reference pavement.
```

## 11. escenario/casa_1.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE modest two-story corner house of Caminito. RED front and ochre-YELLOW left side, green shutters, narrow corner door, simple black iron upper balcony, low decorative parapet and zinc roof, visible economical corrugation lines. Mature urban arcade architecture from approved reference, worn painted sheet metal, NO fancy baroque scrolling. 2:1 isometric full isolated building on thin diamond pavement base, base bottom-center. No lamp, no other buildings, no text. Requested output 512x640px. REAL TRANSPARENT PNG alpha background, NOT black/white backdrop or fake checkerboard. Full asset safely inside canvas, no clipped flags or roofs, 4% margins, base bottom-centered. Approx logical art resolution128x96 for bus,64x80 for house, enlarged nearest-neighbor.
```

## 12. escenario/casa_2.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE Caminito corner house, CYAN front and GREEN side, one-and-half stories, narrow upper balcony with plain navy-yellow flag, simple shutters, modest flat roofline with little central pediment, restrained vine on one side. Same understated corrugated metal architecture as approved reference, no decorative scrollwork. Isometric2:1 whole building, thin diamond base. No text. Requested 512x640px. Real transparent PNG alpha background, not black/white or checkerboard. Entire asset with4% safe margins, no clipping, base bottom-center. Pixel economy like64x80 logical building,128x96 stadium; nearest-neighbor enlargement.
```

## 13. escenario/casa_3.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE Caminito two-story conventillo: orange front, muted purple side, simple long black iron balconies, a few hanging laundry pieces, teal shutters, sheet-metal roof and modest corner parapet. Adult urban arcade architectural proportions, worn painted corrugated metal, no fancy sculpted ornaments. Full isolated building isometric2:1, thin diamond pavement base, no text. Requested 512x640px. Real transparent PNG alpha background, not black/white or checkerboard. Entire asset with4% safe margins, no clipping, base bottom-center. Pixel economy like64x80 logical building,128x96 stadium; nearest-neighbor enlargement.
```

## 14. escenario/farol.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE antique black cast-iron Buenos Aires streetlamp with THREE lanterns on simple curved arms, warm pale-yellow panes. Entire pole and narrow foot visible, slender strong silhouette, angular pixel curves, economical detail, isometric lighting. No surrounding house or scenery. Requested 256x512px. Real transparent PNG alpha background, not black/white or checkerboard. Entire asset with4% safe margins, no clipping, base bottom-center. Pixel economy like64x80 logical building,128x96 stadium; nearest-neighbor enlargement.
```

## 15. escenario/bombonera.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE full stylized La Bombonera football stadium as a pixel-art map building. Navy and ochre-gold horizontal bands, steep HORSESHOE curved stands around rectangular green pitch, ONE exceptionally tall STRAIGHT stand along one side, four light masts. Exterior threequarter isometric view, whole silhouette visible. Concrete structural columns and terraces simple pixel clusters. No neighborhood, letters, sponsor logos or crests. Requested 1024x768px. Real transparent PNG alpha background, not black/white or checkerboard. Entire asset with4% safe margins, no clipping, base bottom-center. Pixel economy like64x80 logical building,128x96 stadium; nearest-neighbor enlargement.
```

## 16. acciones/bajar_hinchas.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, two adult-proportioned red-white supporters jumping from open door of small red bus. Flat dark-red circular badge behind, navy pixel outline, transparent outside badge. Clear simple silhouette at 44px, no text, no glossy bevel. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 17. acciones/refuerzos.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, pickup full of red-white adult football supporters arriving in a skid, one small dust streak. Flat dark burgundy circular badge behind, navy pixel outline, transparent outside badge, very few shapes, readable at44px. No text. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 18. acciones/presidente_fifa.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, generic adult suited sports administrator striking wooden judge's gavel onto desk with two papers. Flat ochre-gold circular badge behind, navy pixel outline, transparent outside. No real-person likeness, letters or logos. Simple readable at44px. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 19. acciones/coimear_comisario.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, hand passing tan envelope with green banknotes sticking out toward generic blue police cap. Flat muted-green circular badge behind, navy pixel outline, transparent outside. No official insignia or text. Few clear shapes at44px. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 20. acciones/cortar_luz.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, utility pole with broken cable, small yellow spark, large gray UNLIT lightbulb next to it. Flat navy-blue circular badge behind, lighter pixel outline, transparent outside. Very simple readable at44px, no text. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 21. acciones/jueguitos.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE square action icon, classic black-white football bouncing just above a navy football boot with two small gold motion stars. Flat muted sky-blue circular badge behind, dark pixel outline, transparent outside. Very simple at44px, no text. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 256x256px, whole art inside4% margin. Draw as a SIMPLE64x64 pixel icon enlarged with NEAREST-NEIGHBOR. Strong shapes, minimal detail.
```

## 22. ui/pesos.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE currency icon for Argentine PESOS: a small stack of colorful fictional Argentine banknotes tied with a tan rubber band, blue/green/ochre flat colors, small RED BUS emblem visible on top note instead of any portrait. No real currency designs, no lettering, no numbers or dollar symbols. Coarse clean pixel clusters, logical32x32, readable at28px. Genuine transparent PNG background, no checkerboard. Target128x128px, generous4% margins. ONE icon only.
```

## 23. ui/logo.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. WIDE HORIZONTAL RETRO ARCADE GAME LOGO. Exact title 'El Bondi' in chunky angular hand-drawn PIXEL BLOCK LETTERS, cream/white with red block outline and dark navy offset pixel shadow. Exact smaller subtitle 'con vos a todas partes' in clearly legible GOLD PIXEL LETTERS underneath, NOT cursive. Tiny red-white coach on right with standing fans atop. Flat restricted palette, coarse pixel edges, 3:1 composition, transparent outside letters/art. No other text. Genuine transparent PNG alpha outside art, no black/white backdrop or checkerboard. Requested 1200x400px, whole art inside4% margin. Logical300x100 pixel logo enlarged4x, be meticulous about exact subtitle spelling.
```

## 24. ui/fondo_menu.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. Main menu fullscreen BACKGROUND only, landscape16:9. Caminito street of approved sheet interpreted as an urban 1990s arcade stage, colorful modest corrugated metal facades and iron balconies along left and right, gray cobbled street foreground and quiet blue sky. Narrow corner house vocabulary, faded teal/ochre/red/mint/navy. Warm afternoon, muted shadows, flat pixel clusters. Central vertical31% strip must be OPEN and low-detail, from sky to foreground for menu overlay, buildings frame outer edges. NO bus, people, text or UI, entirely opaque. Requested output 1280x720px. Compose as320x180 logical pixels enlarged with crisp block edges to1280x720.
```

## 25. ui/mapa_barrio.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. Fullscreen level selection MAP, landscape16:9. Same mature coarse pixel art as reference map. Bird's-eye isometric La Boca: closely packed modest colorful Caminito corrugated-metal homes with simple shutters, narrow corner facades and iron balconies, gray streets. Navy/gold horseshoe stadium upper-right with one tall straight stand. River along bottom full width, dark iron transporter bridge left. THREE EMPTY pale neighborhood plaza clearings of diameter120px in final1280x720 at x250,y520; x640,y390; x1010,y235, linked by pale streets. Last plaza in front of stadium. Keep buildings off these clearings, and top60px/bottom110px visually calm. Do not render pins, numbers, text or UI. Full opaque scene. Requested output 1280x720px. Compose as320x180 logical pixels enlarged with crisp block edges to1280x720.
```

## Fase 3c — Fondos de Mazo y Taller

Pedido de Max del 2026-10-20. Generados con `codex exec` y la hoja de estilo como referencia,
exportados a 1280×720 con nearest-neighbor. Las escenas los tapan con paneles semitransparentes
de 1040 px centrados: los objetos importantes van en los bordes y la franja de arriba.

### ui/fondo_mazo.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, real logos, sponsors, watermarks. Fullscreen BACKGROUND only, landscape 16:9, for the "build your deck" menu screen. Interior of the powerful, old-school office of an Argentine football federation boss, seen frontally from behind a huge dark mahogany executive desk that fills the lower 30% of the frame, desk edge at the very bottom. On the desk at the outer left and right ends: brass desk lamp, rotary phone, a judge gavel, stacks of contracts with red wax seals, envelopes of banknotes, a crystal ashtray with cigar, a generic gold football trophy cup. Back wall: dark wood paneling, framed light-blue-and-white striped pennants and old team photos (no readable text, no real crests), a light-blue and white sky-blue striped national flag on a pole in a corner, glass cabinet full of generic gold trophies, heavy burgundy curtains, warm lamp light, dusty smoky 1990s atmosphere. Desk surface center and the whole central area must be calm, low-detail and fairly dark (UI cards will be drawn over 80% of the center), interesting props only at the outer edges and top band. NO people, NO text, NO UI, entirely opaque. Requested output 1280x720px. Compose as 320x180 logical pixels enlarged with crisp block edges to 1280x720.
```

### ui/fondo_taller.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, real logos, sponsors, watermarks. Fullscreen BACKGROUND only, landscape 16:9, for the bus upgrade shop screen "Taller del bondi". Interior of a gritty 1990s Buenos Aires bus repair garage in La Boca: corrugated metal walls painted faded red and white, steel roof trusses with hanging industrial lamps, a pegboard wall with wrenches and tools, oil drums, stacked big tyres, a hydraulic jack, a workbench with a vice, a red and white striped team flag hung on the wall (no crest), a hand-painted-look sign shape with no readable text, concrete floor with oil stains. At the far right edge, the front half of an elongated RED AND WHITE coach bus with a white diagonal stripe is parked on the service pit, hood open. Central area must be calm, low-detail and fairly dark (UI rows will be drawn over most of the center), interesting props at the outer left and right edges and the top band. Warm tungsten light mixed with cool blue from a high window. NO people, NO text, NO UI, entirely opaque. Requested output 1280x720px. Compose as 320x180 logical pixels enlarged with crisp block edges to 1280x720.
```

## Fase 3b — Animaciones de acciones (pendientes)

Pedido de Max del 2026-10-20. Estas imágenes todavía no existen: el juego usa una forma provisoria
hasta que el PNG esté en su carpeta. Generá cada una con la hoja de estilo como referencia y
pasá el PNG con el nombre exacto. `fx/hincha.png` hoy es un recorte provisorio de un hincha
del techo de `bondi_se.png`; el prompt 26 lo reemplaza por uno corriendo.

## 26. fx/hincha.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE adult River supporter RUNNING to the right, mid-stride, one fist raised, red-white shirt with diagonal red sash, black shorts, sneakers. Same look as the fans standing on the approved bus roof. Isometric 3/4 facing lower right, feet at bottom, small flat shadow. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 128x160. Full figure, 4% margins, feet bottom-centered at 97% height. Design as a 32x40 logical pixel sprite enlarged nearest-neighbor.
```

## 27. fx/camioneta.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE old red Argentine pickup truck (generic 1980s shape, no brand) driving to the RIGHT, isometric 3/4 view with the nose DOWN-RIGHT like the approved bus, white diagonal stripe on the door. FOUR adult red-white supporters standing in the cargo bed, arms up, two small red-white flags, a short dust puff behind the rear wheel. No round badge, no background disc, no frame. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x384. Whole truck inside 4% margins, wheels bottom-centered at 97% height. Logical 128x96 enlarged nearest-neighbor.
```

## 28. fx/martillo.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE big golden judge gavel, the gavel of a football federation president, wooden handle with gold bands, head pointing up-left, tilted 30 degrees. No logos, no text. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 256x256, 4% margins, handle end bottom-centered. Logical 64x64 enlarged nearest-neighbor.
```

## 29. fx/sobre.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE fat brown paper envelope with green Argentine-style banknotes sticking out of the top, generic notes without real faces or numbers. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 128x128, 4% margins, centered. Logical 32x32 enlarged nearest-neighbor.
```

## 30. fx/comisario.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE adult police commissioner, generic Buenos Aires 1990s style: navy uniform, navy peaked cap with small gold badge (no real insignia), thick moustache, big belly, slyly putting an envelope of cash into his jacket pocket, looking sideways. Normal adult proportions. Isometric 3/4 facing lower left, feet at bottom, small flat shadow. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512, 4% margins, feet bottom-centered at 97% height. Logical 64x64 enlarged nearest-neighbor.
```

## 31. fx/crack.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE adult River star player doing keepie-uppies: white shirt with red diagonal sash, black shorts, white socks, balancing on one leg with the other knee raised, arms out for balance. Generic face, NO resemblance to any real footballer, no number, no sponsor. Leave empty space above the raised knee: the ball is a separate sprite. Isometric 3/4 facing lower right, feet at bottom, small flat shadow. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 512x512, 4% margins, feet bottom-centered at 97% height. Logical 64x64 enlarged nearest-neighbor.
```

## 32. fx/pelota.png

```text
Use case: stylized-concept. ONE production videogame asset for El Bondi. Match attached APPROVED NEW PIXEL ART reference, not mobile cartoon art. 1990s urban 2D arcade hand-placed pixel aesthetic, restrained NES simplicity and early PlayStation texture economy. Sharp visibly square pixel clusters, angular silhouettes, limited palette 24-32 colors, 2-3 FLAT shades per material, navy outlines and sparse dithering. Adult humans with NORMAL head size about1/7 body, not cute chibi. Worn working-class Caminito corrugated architecture, restrained warm afternoon colors. No smooth gradients, antialiasing, blur, glossy 3D, soft airbrushed shading, voxel cubes, big heads, real crests, sponsors, watermarks. ONE classic white football with black pentagons, slightly worn. Genuine transparent PNG alpha background, no white/black backdrop or fake checkerboard. Requested 64x64, centered, 4% margins. Logical 16x16 enlarged nearest-neighbor.
```

### Casas: la proyección tiene que ser 2:1

Las tres casas salieron dibujadas a ~19° y la grilla del juego es 2:1 (26,6°). Se corrigieron
con un corte vertical por columna (cada columna de píxeles sube según su distancia a la
esquina del frente), que no deforma el pixel art. Si se regeneran, agregar al prompt:
*TRUE 2:1 isometric: every horizontal edge rises exactly 1 pixel every 2 pixels; base footprint
is a 2:1 diamond as wide as the canvas.*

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

## Nivel 4: Gorilón (2026-10-20)

Assets aprobados por Max: estadio pixel v2, secuencias v1 y monitos v1. Derivados con ImageGen integrado: fondos transparentes, arena sin boss/micro y tira de combate. Se conservan piluso, camiseta azul y oro, proporciones y gesto Topo Gigio de la referencia aportada. Sin escudos, sponsors ni cara humana.

- `boss/arena.png`: 1536×1024, alfa, estadio vacío con calle y casas.
- `boss/sequences.png`: 1536×1024, alfa, cuatro filas de cuatro poses.
- `boss/combat.png`: 2172×724, alfa, espera/piedrazo/cansancio.
- `boss/monitos.png`: 1536×1024, alfa, tres variantes y acciones.

Las regiones y pivotes se registran en `scenes/bossFrames.ts`. Son poses clave animadas por el motor con cambios de cuadro y movimiento; no una animación dibujada con interpolación completa. Cada textura tiene fallback geométrico.


## Ampliación de barrio y animaciones — 2026-10-20

Arte generado con la herramienta integrada `image_gen`, exportado con alpha binario y escalado nearest-neighbor. Los 35 prompts completos, destinos y tamaños están en [PROMPTS_AMPLIACION_2026-10-20.json](PROMPTS_AMPLIACION_2026-10-20.json). Las imágenes finales viven en `frontend/src/assets/barrio/`, `unidades/`, `bondi/` y `fx/afa_call.png`. No dependen de rutas de generación externas.

### Catálogo de lotes

Cada celda del barrio tiene calle, pasaje, vereda o un lote; no hay celdas vacías. Las piezas rectangulares pueden intercambiar sus ejes mediante espejado. Los edificios no invaden la zona de movimiento de enemigos. La Bombonera conserva un lote propio de 6×5.

| Asset | Cuadrícula | Ubicación |
|---|---|---|
| Casa roja (`casa_roja`) | 1×1 | Entre medianeras |
| Casa azul (`casa_azul`) | 1×1 | Entre medianeras |
| Casa verde (`casa_verde`) | 1×1 | Entre medianeras |
| Casa con balcón (`casa_balcon`) | 1×1 | Ambas |
| Esquina amarilla (`esquina_amarilla`) | 1×1 | Sólo esquina |
| Esquina celeste (`esquina_celeste`) | 1×1 | Sólo esquina |
| Conventillo (`conventillo`) | 1×2 | Entre medianeras |
| Almacén (`almacen`) | 1×2 | Sólo esquina |
| Comisaría (`comisaria`) | 1×2 | Entre medianeras |
| Panadería (`panaderia`) | 1×2 | Entre medianeras |
| Kiosco (`kiosco`) | 1×1 | Sólo esquina |
| Bar de esquina (`bar_esquina`) | 1×2 | Sólo esquina |
| Taller (`taller`) | 1×2 | Entre medianeras |
| Club del barrio (`club_barrio`) | 2×2 | Entre medianeras |
| Plaza arbolada (`plaza_arbolada`) | 2×2 | Ambas |
| Plaza con canchita (`plaza_cancha`) | 2×2 | Ambas |
| Plaza del barrio (`plaza_monumento`) | 2×2 | Ambas |
| Pasaje peatonal (`pasaje`) | 1×2 | Ambas |
| Patio compartido (`patio`) | 1×1 | Ambas |
| Jardín de vereda (`jardin`) | 1×1 | Ambas |

### Fotogramas

Barra y sindicalista tienen tres variantes de piel y tiras horizontales de 640×160, celdas de 128×160: `0,1,2` caminar, `3` tirar piedra / hablar por teléfono, `4` derrota. Al detenerse usan el cuadro 1; la derrota se desvanece en 1800 ms. Líder, musicalizador y balconero tienen el original y variantes v2/v3. El tono de piel no modifica estadísticas.

Micro SE/NE: tiras de 768×192, tres cuadros de 256×192; hinchas parados arriba, brazos y banderas en movimiento. Se usan en el vehículo principal y en refuerzos. La llamada AFA usa un retrato de 512×384 dentro de un recuadro fijo en la parte superior. `animation.json` configura tiempos; pausa y velocidad afectan poses y efectos.

Los faroles se colocan como objetos independientes. Cortar la luz apaga su halo y oscurece el farol sólo dentro del radio de la acción, desde el impacto hasta que vence el efecto. Los faroles de fuera del radio siguen encendidos.
# Reparaciones visuales · 2026-10-22

Generación integrada con ImageGen. Fondo alfa real, píxel nítido, contorno oscuro, estética arcade 90s del juego, sin letras ni marcas.

- `fx/gordo_ventilador.png`: hoja 1024×1024, 2×2 celdas iguales. Hincha adulto corpulento con short azul y amarillo, panza visible, gira su remera azul y amarilla como hélice sobre la cabeza. Cuatro ángulos de hélice, cuerpo y escala idénticos, sprite completo centrado en cada celda.
- `fx/crack_anim.png`: hoja 1024×1024, 2×2 celdas iguales. Futbolista ficticio adulto, pelo oscuro, camiseta blanca con banda roja, short negro. Cuatro poses alternando pies al hacer jueguitos, sin pelota (animada aparte), pies en la misma línea y figura completa.
- `boss/gorilon_v2.png`: hoja 1536×1024, 3×2 celdas iguales. Gorila marrón con camiseta azul y franja amarilla y gorrito, torso superior. Poses: espera con manos apoyadas, levanta piedra, agotado, canta, golpea bombo, Topo Gigio. Sin pared, estadio ni plataforma: la oclusión usa la fachada real de la arena. Misma escala y base en las seis celdas.
