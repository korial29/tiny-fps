// What Kazehime's parts are dyed with, in the vertices' colours: a worn white cloth that goes to slate in torn
// waves at its ends, its red lining, porcelain, her light.
import { fbm } from '../../shared/maths/noise';
import { clamp } from '../../shared/maths/clamp';
import { blend } from '../shape/vec';
import type { Dye } from './cloth';
import type { State } from './bench';
import { BLOOD, COLD, ICE, OUT, RED, SLATE, WHITE, WORN } from './data/paint';

export const CLOTH = -1;

/** The white cloth: `end` where along it its slate begins, in waves, `dim` how the folds shade it (0 none to 1). */
export const robe =
  (s: State, end: number, seed: number, dim: (u: number, v: number) => number = () => 0): Dye =>
  (u, v, p) => {
    const k = 1 - 0.42 * clamp(dim(u, v), 0, 1);
    const wave = end + 0.16 * Math.sin(u * 13 + seed) + 0.09 * Math.sin(u * 29 + seed * 2.3);
    const n = fbm(p[0] * 5 + seed, p[1] * 1.6 + p[2] * 4, 7, 2);
    const grey = clamp(0.18 * (n - 0.4) + 0.45 * clamp((v - end + 1) / 1.2, 0, 1), 0, 0.7);
    let c = blend(WHITE, WORN, grey);
    if (v > wave) {
      c = SLATE.map(x => x * (1.5 - 0.6 * n));
    }
    return c.map(x => x * k * (s.dead ? 0.85 : 1));
  };

/** One colour, darker in its folds and mottled a little. */
export const plain =
  (rgb: readonly number[], dim: (u: number, v: number) => number = () => 0, spots = 0.3): Dye =>
  (u, v, p) => {
    const n = fbm(p[0] * 9, p[1] * 7 + p[2] * 6, 3, 2);
    const k = (1 - 0.5 * clamp(dim(u, v), 0, 1)) * (1 + spots * (n - 0.5));
    return rgb.map(x => x * k);
  };

export const lining = plain(blend(RED, BLOOD, 0.35));

/** Her light as a colour and a layer: ice, or what is left of it. */
export const glow = (s: State, k = 1): { rgb: number[]; layer: number } =>
  s.dead ? { rgb: [...OUT], layer: -1 } : { rgb: ICE.map(v => v * k), layer: -2 };
export const cold = (k = 1) => COLD.map(v => v * k);

/** A number in 0..1 that is the same each time for `i` and `seed`. */
export const chance = (i: number, seed: number) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
