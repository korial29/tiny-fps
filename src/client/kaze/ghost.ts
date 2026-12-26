// Kazehime half transparent, a spirit while a shrine stands: her own pieces just under the smoke's layer (-3), which
// the engine draws see-through already, a grey and a blue a vertex and how opaque it is. The shader takes what
// is seen edge on for thinner: her outline goes, her folds stay; in the
// pixel mode her outline stays and her folds are half seen through (render/pixel/bands.ts SPIRIT_DOOR).
import { STRIDE } from '../mesh';
import { fbm } from '../../shared/maths/noise';
import { clamp } from '../../shared/maths/clamp';
import { GHOST } from './data/paint';

/** The parts that hold more of her than the rest: the face, the crest, the hands. */
const FIRM = new Set(['head', 'hands', 'neck']);

export const ghosted = (v: readonly number[], part: string): number[] => {
  const o = v.slice();
  const firm = FIRM.has(part);
  for (let i = 0; i < o.length; i += STRIDE) {
    if (o[i + 8] <= -2 && o[i + 8] > -2.5) {
      // Her light stays her light.
      continue;
    }
    const light = 0.3 * o[i + 6] + 0.55 * o[i + 7] + 0.15 * o[i + 9];
    const n = fbm(o[i] * 7 + o[i + 2] * 5, o[i + 1] * 5, 13, 2);
    const grey = GHOST.grey[0] + (GHOST.grey[1] - GHOST.grey[0]) * clamp(light * 1.15, 0, 1);
    o[i + 6] = grey;
    o[i + 7] = firm ? GHOST.solid : clamp(GHOST.thin + 0.9 * (n - 0.42), 0.05, 0.9);
    o[i + 8] = GHOST.layer;
    o[i + 9] = grey * GHOST.blue;
  }
  return o;
};
