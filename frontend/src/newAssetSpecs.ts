import type { AssetSpec } from './assetSpecs';

export const NEIGHBORHOOD_ASSETS: AssetSpec[] = [
  {
    "key": "casa_roja",
    "file": "barrio/casa_roja.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Casa roja, lote 1×1, esquina: forbidden"
  },
  {
    "key": "casa_azul",
    "file": "barrio/casa_azul.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Casa azul, lote 1×1, esquina: forbidden"
  },
  {
    "key": "casa_verde",
    "file": "barrio/casa_verde.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Casa verde, lote 1×1, esquina: forbidden"
  },
  {
    "key": "casa_balcon",
    "file": "barrio/casa_balcon.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Casa con balcón, lote 1×1, esquina: any"
  },
  {
    "key": "esquina_amarilla",
    "file": "barrio/esquina_amarilla.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Esquina amarilla, lote 1×1, esquina: required"
  },
  {
    "key": "esquina_celeste",
    "file": "barrio/esquina_celeste.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Esquina celeste, lote 1×1, esquina: required"
  },
  {
    "key": "conventillo",
    "file": "barrio/conventillo.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Conventillo, lote 1×2, esquina: forbidden"
  },
  {
    "key": "almacen",
    "file": "barrio/almacen.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Almacén, lote 1×2, esquina: required"
  },
  {
    "key": "comisaria",
    "file": "barrio/comisaria.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Comisaría, lote 1×2, esquina: forbidden"
  },
  {
    "key": "panaderia",
    "file": "barrio/panaderia.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Panadería, lote 1×2, esquina: forbidden"
  },
  {
    "key": "kiosco",
    "file": "barrio/kiosco.png",
    "width": 512,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Kiosco, lote 1×1, esquina: required"
  },
  {
    "key": "bar_esquina",
    "file": "barrio/bar_esquina.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Bar de esquina, lote 1×2, esquina: required"
  },
  {
    "key": "taller",
    "file": "barrio/taller.png",
    "width": 768,
    "height": 896,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Taller, lote 1×2, esquina: forbidden"
  },
  {
    "key": "club_barrio",
    "file": "barrio/club_barrio.png",
    "width": 1024,
    "height": 1024,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Club del barrio, lote 2×2, esquina: forbidden"
  },
  {
    "key": "plaza_arbolada",
    "file": "barrio/plaza_arbolada.png",
    "width": 1024,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Plaza arbolada, lote 2×2, esquina: any"
  },
  {
    "key": "plaza_cancha",
    "file": "barrio/plaza_cancha.png",
    "width": 1024,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Plaza con canchita, lote 2×2, esquina: any"
  },
  {
    "key": "plaza_monumento",
    "file": "barrio/plaza_monumento.png",
    "width": 1024,
    "height": 768,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Plaza del barrio, lote 2×2, esquina: any"
  },
  {
    "key": "pasaje",
    "file": "barrio/pasaje.png",
    "width": 768,
    "height": 640,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Pasaje peatonal, lote 1×2, esquina: any"
  },
  {
    "key": "patio",
    "file": "barrio/patio.png",
    "width": 512,
    "height": 512,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Patio compartido, lote 1×1, esquina: any"
  },
  {
    "key": "jardin",
    "file": "barrio/jardin.png",
    "width": 512,
    "height": 512,
    "transparent": true,
    "anchorY": 0.97,
    "description": "Jardín de vereda, lote 1×1, esquina: any"
  }
];

export const UNIT_ASSETS: AssetSpec[] = [
  {
    "key": "barra_v1",
    "file": "unidades/barra_v1.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 52,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "barra, variante 1: 3 pasos, tirar piedra, derrota"
  },
  {
    "key": "barra_v2",
    "file": "unidades/barra_v2.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 52,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "barra, variante 2: 3 pasos, tirar piedra, derrota"
  },
  {
    "key": "barra_v3",
    "file": "unidades/barra_v3.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 52,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "barra, variante 3: 3 pasos, tirar piedra, derrota"
  },
  {
    "key": "sindicalista_v1",
    "file": "unidades/sindicalista_v1.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 58,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "sindicalista, variante 1: 3 pasos, hablar por teléfono, derrota"
  },
  {
    "key": "sindicalista_v2",
    "file": "unidades/sindicalista_v2.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 58,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "sindicalista, variante 2: 3 pasos, hablar por teléfono, derrota"
  },
  {
    "key": "sindicalista_v3",
    "file": "unidades/sindicalista_v3.png",
    "width": 640,
    "height": 160,
    "transparent": true,
    "display": 58,
    "anchorY": 0.94,
    "frames": {
      "width": 128,
      "height": 160,
      "count": 5
    },
    "description": "sindicalista, variante 3: 3 pasos, hablar por teléfono, derrota"
  },
  {
    "key": "lider_v2",
    "file": "unidades/lider_v2.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 66,
    "anchorY": 0.94,
    "description": "lider, variante 2, tono de piel medio"
  },
  {
    "key": "lider_v3",
    "file": "unidades/lider_v3.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 66,
    "anchorY": 0.94,
    "description": "lider, variante 3, tono de piel oscuro"
  },
  {
    "key": "musicalizador_v2",
    "file": "unidades/musicalizador_v2.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 62,
    "anchorY": 0.94,
    "description": "musicalizador, variante 2, tono de piel medio"
  },
  {
    "key": "musicalizador_v3",
    "file": "unidades/musicalizador_v3.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 62,
    "anchorY": 0.94,
    "description": "musicalizador, variante 3, tono de piel oscuro"
  },
  {
    "key": "balconero_v2",
    "file": "unidades/balconero_v2.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 76,
    "anchorY": 0.94,
    "description": "balconero, variante 2, tono de piel medio"
  },
  {
    "key": "balconero_v3",
    "file": "unidades/balconero_v3.png",
    "width": 128,
    "height": 160,
    "transparent": true,
    "display": 76,
    "anchorY": 0.94,
    "description": "balconero, variante 3, tono de piel oscuro"
  },
  {
    "key": "bondi_se_anim",
    "file": "bondi/bondi_se_anim.png",
    "width": 768,
    "height": 192,
    "transparent": true,
    "display": 96,
    "anchorY": 0.94,
    "frames": {
      "width": 256,
      "height": 192,
      "count": 3
    },
    "description": "Micro se, 3 fotogramas de ruedas y banderas"
  },
  {
    "key": "bondi_ne_anim",
    "file": "bondi/bondi_ne_anim.png",
    "width": 768,
    "height": 192,
    "transparent": true,
    "display": 96,
    "anchorY": 0.94,
    "frames": {
      "width": 256,
      "height": 192,
      "count": 3
    },
    "description": "Micro ne, 3 fotogramas de ruedas y banderas"
  },
  {
    "key": "fx_afa_call",
    "file": "fx/afa_call.png",
    "width": 512,
    "height": 384,
    "transparent": false,
    "description": "Retrato pixel art de dirigente genérico en videollamada"
  }
];
