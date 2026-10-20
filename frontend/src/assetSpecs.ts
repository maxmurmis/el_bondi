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
  { key: 'logo', file: 'ui/logo.png', width: 1200, height: 400, transparent: true, description: 'Logo "El Bondi" con el subtítulo "con vos a todas partes"' },
  { key: 'mapa_barrio', file: 'ui/mapa_barrio.png', width: 1280, height: 720, transparent: false, description: 'Mapa ilustrado de La Boca para elegir nivel' },
  { key: 'fondo_menu', file: 'ui/fondo_menu.png', width: 1280, height: 720, transparent: false, description: 'Fondo del menú principal' },
  { key: 'dolar_blue', file: 'ui/dolar_blue.png', width: 128, height: 128, transparent: true, display: 28, description: 'Ícono de la moneda entre partidas' },

  { key: 'bondi_se', file: 'bondi/bondi_se.png', width: 768, height: 576, transparent: true, display: 70, description: 'Ómnibus mirando abajo-derecha (sureste)' },
  { key: 'bondi_ne', file: 'bondi/bondi_ne.png', width: 768, height: 576, transparent: true, display: 70, description: 'Ómnibus mirando arriba-derecha (noreste)' },

  character('barra', 'Barra brava: soldado raso', 52),
  character('lider', 'Líder de la barra: gordo con escopeta de cotillón', 66),
  character('sindicalista', 'Sindicalista: hombre de traje', 58),
  character('musicalizador', 'Musicalizador: gordo con bombo', 62),
  character('balconero', 'Balconero: vecino en un balcón con macetas', 76),

  { key: 'suelo_1', file: 'escenario/suelo_1.png', width: 256, height: 128, transparent: true, description: 'Baldosa isométrica de vereda/adoquín' },
  { key: 'suelo_2', file: 'escenario/suelo_2.png', width: 256, height: 128, transparent: true, description: 'Variante de baldosa, para cortar la repetición' },
  { key: 'calle', file: 'escenario/calle.png', width: 256, height: 128, transparent: true, description: 'Baldosa isométrica de calle empedrada' },
  { key: 'casa_1', file: 'escenario/casa_1.png', width: 512, height: 640, transparent: true, display: 120, description: 'Casa de chapa de Caminito, variante 1' },
  { key: 'casa_2', file: 'escenario/casa_2.png', width: 512, height: 640, transparent: true, display: 120, description: 'Casa de chapa de Caminito, variante 2' },
  { key: 'casa_3', file: 'escenario/casa_3.png', width: 512, height: 640, transparent: true, display: 120, description: 'Conventillo con balcones, variante 3' },
  { key: 'farol', file: 'escenario/farol.png', width: 256, height: 512, transparent: true, display: 80, description: 'Farol de hierro antiguo' },
  { key: 'bombonera', file: 'escenario/bombonera.png', width: 1024, height: 768, transparent: true, display: 260, description: 'Estadio estilizado azul y oro (parodia, sin escudos)' },

  ...['bajar_hinchas', 'refuerzos', 'presidente_fifa', 'coimear_comisario', 'cortar_luz', 'jueguitos'].map(
    (id): AssetSpec => ({ key: `accion_${id}`, file: `acciones/${id}.png`, width: 256, height: 256, transparent: true, display: 44, description: `Ícono de la acción ${id}` }),
  ),
];

export const ASSET_BY_KEY = Object.fromEntries(ASSET_SPECS.map((a) => [a.key, a]));
