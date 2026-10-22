import { NEIGHBORHOOD_ASSETS, UNIT_ASSETS } from './newAssetSpecs';
/*
 * Every image the game knows how to use. This list is the contract with the art pipeline:
 * docs/arte/PROMPTS_GPT.md is written from it and `npm run assets` checks files against it.
 *
 * Files go in frontend/src/assets/<file>. A missing file is fine: the game draws a placeholder.
 * Sizes are the size of the PNG; `display` is how big it shows in game, in screen pixels.
 */

export interface AssetSpec {
  key: string;
  file: string;
  width: number;
  height: number;
  transparent: boolean;
  /** Height on screen in game pixels; the sprite is scaled to it keeping its aspect. */
  display?: number;
  /** Where the feet are, as a fraction of the PNG height. Default 1 (the bottom edge). */
  anchorY?: number;
  /** Horizontal sprite strip, every cell has the same size and anchor. */
  frames?: { width: number; height: number; count: number };
  description: string;
}

const character = (key: string, description: string, display: number): AssetSpec => ({
  key,
  file: `defensores/${key}.png`,
  width: 512,
  height: 512,
  transparent: true,
  display,
  description,
});

export const ASSET_SPECS: AssetSpec[] = [
  { key: 'gordo_ventilador', file: 'fx/gordo_ventilador.png', width: 1024, height: 1024, transparent: true, display: 126, frames: { width: 512, height: 512, count: 4 }, description: 'Gordo Ventilador: 4 poses de vuelo con remera giratoria, grilla 2×2' },
  { key: 'fx_crack_anim', file: 'fx/crack_anim.png', width: 1024, height: 1024, transparent: true, display: 90, frames: { width: 512, height: 512, count: 4 }, description: 'Famoso haciendo jueguitos: 4 poses de pies alternados, sin pelota, grilla 2×2' },
  { key: 'gorilon_v2', file: 'boss/gorilon_v2.png', width: 1536, height: 1024, transparent: true, frames: { width: 512, height: 512, count: 6 }, description: 'Gorilón sin pared incrustada: reposo, piedrazo, cansancio, canto, bombo y Topo Gigio. Grilla 3×2, anclaje idéntico' },
  { key: 'arena_bombonera', file: 'boss/arena.png', width: 1536, height: 1024, transparent: true, description: 'Bombonera vacía, calles y casas: arena del nivel 4' },
  { key: 'gorilon_sequences', file: 'boss/sequences.png', width: 1536, height: 1024, transparent: true, description: '16 poses clave: risa/canto, bombo, escondite y Topo Gigio' },
  { key: 'gorilon_combat', file: 'boss/combat.png', width: 2172, height: 724, transparent: true, description: 'Tres poses de combate: espera, piedrazo y vulnerable' },
  { key: 'monitos', file: 'boss/monitos.png', width: 1536, height: 1024, transparent: true, description: 'Trepador, cascotero y abanderado, con poses de acción' },

  ...NEIGHBORHOOD_ASSETS,
  ...UNIT_ASSETS,
  { key: 'logo', file: 'ui/logo.png', width: 1200, height: 400, transparent: true, description: 'Logo "El Bondi" con el subtítulo "con vos a todas partes"' },
  { key: 'mapa_barrio', file: 'ui/mapa_barrio.png', width: 1280, height: 720, transparent: false, description: 'Mapa ilustrado de La Boca para elegir nivel' },
  { key: 'fondo_menu', file: 'ui/fondo_menu.png', width: 1280, height: 720, transparent: false, description: 'Fondo del menú principal' },
  { key: 'fondo_mazo', file: 'ui/fondo_mazo.png', width: 1280, height: 720, transparent: false, description: 'Fondo de "Armá tu mazo": despacho del jefe de la federación de fútbol' },
  { key: 'fondo_taller', file: 'ui/fondo_taller.png', width: 1280, height: 720, transparent: false, description: 'Fondo del Taller del bondi: galpón de reparación de colectivos' },
  { key: 'pesos', file: 'ui/pesos.png', width: 128, height: 128, transparent: true, display: 28, description: 'Ícono de la plata: billetes de pesos' },

  { key: 'bondi_se', file: 'bondi/bondi_se.png', width: 768, height: 576, transparent: true, display: 96, description: 'Ómnibus mirando abajo-derecha (sureste)' },
  { key: 'bondi_ne', file: 'bondi/bondi_ne.png', width: 768, height: 576, transparent: true, display: 96, description: 'Ómnibus mirando arriba-derecha (noreste)' },

  character('barra', 'Barra brava: soldado raso', 52),
  character('lider', 'Líder de la barra: gordo con escopeta de cotillón', 66),
  character('sindicalista', 'Sindicalista: hombre de traje', 58),
  character('musicalizador', 'Musicalizador: gordo con bombo', 62),
  character('balconero', 'Balconero: vecino en un balcón con macetas', 76),

  { key: 'suelo_1', file: 'escenario/suelo_1.png', width: 256, height: 128, transparent: true, description: 'Baldosa isométrica de vereda/adoquín' },
  { key: 'suelo_2', file: 'escenario/suelo_2.png', width: 256, height: 128, transparent: true, description: 'Variante de baldosa, para cortar la repetición' },
  { key: 'calle', file: 'escenario/calle.png', width: 256, height: 128, transparent: true, description: 'Baldosa isométrica de calle empedrada' },
  { key: 'casa_1', file: 'escenario/casa_1.png', width: 512, height: 640, transparent: true, display: 135, anchorY: 0.97, description: 'Casa de chapa de Caminito, variante 1' },
  { key: 'casa_2', file: 'escenario/casa_2.png', width: 512, height: 640, transparent: true, display: 135, anchorY: 0.97, description: 'Casa de chapa de Caminito, variante 2' },
  { key: 'casa_3', file: 'escenario/casa_3.png', width: 512, height: 640, transparent: true, display: 135, anchorY: 0.97, description: 'Conventillo con balcones, variante 3' },
  { key: 'farol', file: 'escenario/farol.png', width: 256, height: 512, transparent: true, display: 80, description: 'Farol de hierro antiguo' },
  { key: 'bombonera', file: 'escenario/bombonera.png', width: 1024, height: 768, transparent: true, display: 260, description: 'Estadio estilizado azul y oro (parodia, sin escudos)' },

  { key: 'fx_hincha', file: 'fx/hincha.png', width: 128, height: 160, transparent: true, display: 40, description: 'Hincha de River que baja del bondi y corre (animaciones de bajar hinchas y refuerzos)' },
  { key: 'fx_camioneta', file: 'fx/camioneta.png', width: 512, height: 384, transparent: true, display: 70, description: 'Camioneta roja de los refuerzos, con hinchas y banderas en la caja, mirando a la derecha' },
  { key: 'fx_martillo', file: 'fx/martillo.png', width: 256, height: 256, transparent: true, display: 64, description: 'Martillo de juez dorado del presidente de la FIFA' },
  { key: 'fx_sobre', file: 'fx/sobre.png', width: 128, height: 128, transparent: true, display: 28, description: 'Sobre de papel madera con billetes asomando (la coima)' },
  { key: 'fx_comisario', file: 'fx/comisario.png', width: 512, height: 512, transparent: true, display: 62, description: 'Comisario de policía que se guarda la coima' },
  { key: 'fx_crack', file: 'fx/crack.png', width: 512, height: 512, transparent: true, display: 64, description: 'Crack de River haciendo jueguitos (sin parecido a un jugador real)' },
  { key: 'fx_pelota', file: 'fx/pelota.png', width: 64, height: 64, transparent: true, display: 14, description: 'Pelota de fútbol clásica blanca y negra' },

  ...['bajar_hinchas', 'refuerzos', 'presidente_fifa', 'coimear_comisario', 'cortar_luz', 'jueguitos'].map(
    (id): AssetSpec => ({ key: `accion_${id}`, file: `acciones/${id}.png`, width: 256, height: 256, transparent: true, display: 44, description: `Ícono de la acción ${id}` }),
  ),
];

export const ASSET_BY_KEY = Object.fromEntries(ASSET_SPECS.map((a) => [a.key, a]));
