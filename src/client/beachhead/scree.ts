// The scree at the landing's cliffs' foot (the user, 2026-12-22): the fallen boulders of
// shared/beachhead/scree.ts, solid, and the stones round them, drawn only: too low to stop a foot.
import { BLOCKS, footX } from '../../shared/beachhead/cliff';
import { gy } from '../../shared/beachhead/ground';
import { FALLEN } from '../../shared/beachhead/scree';
import { massed } from '../../shared/beach/rocks';
import { hash } from '../../shared/maths/hash';
import { FRAME } from '../../shared/beachhead/frame';
import { rock } from '../jungle/rocks';
import { STRIDE } from '../mesh';

/** Stones tried every `step` m along the foot, `empty` of them left out, `out` m off the rock at most, `r` m across (a range). */
const STONES = { step: 0.9, empty: 0.25, out: 3.2, r: [0.22, 0.6] };
/** The bays' blocks: the climbs' feet, where few stones lie. */
const bays = BLOCKS.map((b, i) => [i ? BLOCKS[i - 1].to : -Infinity, b.to, b.rough]).filter(
  ([a, b, rough]) => b - a > 15 && Number.isFinite(b - a) && rough < 1,
);

/** Metres a boulder is drawn out of its boxes at most: the boxes' steps, the drawing's curves. */
const OUT = 0.05;
/** A solid boulder: Landfall's granite block, its points further than OUT from the boxes that stop a body (beach/rocks.ts massed()) drawn in to them, so that none is walked into. */
export const boulder = (o: number[], b: number[]) => {
  const [x, z, R, H, s] = b;
  const parts = massed(x, z, R, H, s, Infinity, gy);
  const from = o.length;
  rock(o, gy, b, 3);
  for (let i = from; i < o.length; i += STRIDE) {
    if (o[i + 1] < gy(o[i], o[i + 2]) - 0.2) {
      continue;
    }
    let [best, to] = [Infinity, [0, 0, 0]];
    for (const p of parts) {
      const at = [0, 1, 2].map(k => Math.min(Math.max(o[i + k], p[k]), p[k + 3]));
      const d = Math.hypot(at[0] - o[i], at[1] - o[i + 1], at[2] - o[i + 2]);
      if (d < best) {
        [best, to] = [d, at];
      }
    }
    if (best > OUT) {
      for (let k = 0; k < 3; k++) {
        o[i + k] = to[k] + ((o[i + k] - to[k]) * OUT) / best;
      }
    }
  }
};

export const scree = (o: number[]) => {
  FALLEN.forEach(b => boulder(o, b));
  const { step, empty, out, r } = STONES;
  for (let i = 0; i * step < FRAME.wide; i++) {
    const h = (k: number) => hash(i, k, 211);
    const z = (i + h(1)) * step;
    const bay = bays.some(([a, b]) => z > a && z < b);
    if (h(0) < (bay ? 0.75 : empty)) {
      continue;
    }
    // Smaller the further they rolled.
    const far = h(2) * h(3);
    const R = r[0] + (r[1] - r[0]) * h(4) * (1 - 0.6 * far);
    rock(o, gy, [footX(z) - 0.4 - out * far, z, R, R * (0.6 + 0.4 * h(5)), 440 + i], 1);
  }
};
