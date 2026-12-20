// The Dictator's colours on the marine's skin and armour (dictator/data.ts): the palette's regions
// he wears (skin/head.ts palette()), his armour's livery and the pieces of it he has on.
import type { Ranked } from '../armor/rank/pieces';
import type { Livery } from '../deathmatch/livery';
import {
  BELT,
  BROW,
  GLOVE,
  HAIR,
  IRIS,
  JACKET,
  PANTS,
  SOLE,
  STRIPE,
  STRIPE_LOW,
  STUBBLE,
  TRIM,
  UPPER,
} from '../skin/head';
import { COLOR, COVERED } from './data';

/** The palette's region between the beard's shadow and the skin (skin/head.ts: STUBBLE's edge). */
const STUBBLE_EDGE = STUBBLE + 1;

/** His armour: dark burnished plates, gold details. */
export const LIVERY: Livery = {
  plate: COLOR.plate,
  accent: COLOR.gold,
  breast: false,
  sign: COLOR.gold,
  stump: COLOR.crimson,
};

/** The armour he wears whatever the rank the roster gives him: the chest's and the shoulders', no helmet. */
export const RANKED: Ranked = { cover: COVERED, helmet: false };

/**
 * His regions over the palette `c` made for his skin: the crimson coat's sleeves and trim, dark
 * trousers, black boots and gloves, a bald head, grey brows and a grey beard painted where the
 * shaved beard's shadow is (the pointed beard of regalia.ts over its chin), pale eyes.
 */
export const robe = (c: number[][]) => {
  const skin = c[3];
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v * (1 - k) + b[i] * k);
  c[JACKET] = COLOR.crimson;
  c[TRIM] = COLOR.gold;
  c[PANTS] = COLOR.trousers;
  c[UPPER] = COLOR.leather;
  c[SOLE] = COLOR.sole;
  c[GLOVE] = COLOR.leather;
  c[HAIR] = mix(skin, COLOR.grey, 0.12).map(v => v * 0.95);
  c[BROW] = COLOR.grey;
  c[STUBBLE] = COLOR.grey;
  c[STUBBLE_EDGE] = mix(skin, COLOR.grey, 0.6);
  c[IRIS] = COLOR.iris;
  [c[STRIPE], c[STRIPE_LOW], c[BELT]] = [COLOR.crimson, COLOR.trousers, COLOR.leather];
};
