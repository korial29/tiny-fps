// The street's dirt on a car's paint.
import { blend, clamp01, mottle } from '../kit';
import type { Dye, Rgb } from '../kit';

/** Paint with the street's dirt up its sills, dust over it, a scorch here and there. */
export const dirty =
  (rgb: Rgb, seed: number): Dye =>
  ([x, y, z], n) => {
    const low = clamp01((0.62 - y) * 1.8) * (0.45 + 0.55 * mottle([x, y, z], 0.3, seed));
    const dust = 0.16 * clamp01(mottle([x, y, z], 0.8, seed + 4) * 2 - 0.5) * clamp01(n[1]);
    return blend(blend(rgb, [0.085, 0.075, 0.062], low * 0.85), [0.3, 0.27, 0.23], dust);
  };
