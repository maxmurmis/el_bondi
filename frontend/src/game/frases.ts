import raw from '../data/frases.json';

/** Victory quotes. Edit frontend/src/data/frases.json to add or change them. */
export interface Frase {
  texto: string;
  autor: string;
}

export const frases = raw as Frase[];

/** Pick a quote with a random number in [0, 1). */
export function pickFrase(rnd: number): Frase {
  return frases[Math.min(frases.length - 1, Math.floor(rnd * frases.length))];
}
