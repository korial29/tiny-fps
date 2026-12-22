// The scree at the landing's cliffs' foot (the user, 2026-12-22): the fallen boulders of
// shared/beachhead/scree.ts, solid, and the stones round them, drawn only: too low to stop a foot.
import { BLOCKS, footX } from '../../shared/beachhead/cliff';
import { gy } from '../../shared/beachhead/ground';
import { FALLEN } from '../../shared/beachhead/scree';
import { hash } from '../../shared/maths/hash';
import { FRAME } from '../../shared/beachhead/frame';
import { rock } from '../jungle/rocks';

/** Stones tried every `step` m along the foot, `empty` of them left out, `out` m off the rock at most, `r` m across (a range). */
const STONES = { step: 0.9, empty: 0.25, out: 3.2, r: [0.22, 0.6] };
/** The bays' blocks: the climbs' feet, where few stones lie. */
const bays = BLOCKS.map((b, i) => [i ? BLOCKS[i - 1].to : -Infinity, b.to, b.rough]).filter(
  ([a, b, rough]) => b - a > 15 && Number.isFinite(b - a) && rough < 1,
);

export const scree = (o: number[]) => {
  FALLEN.forEach(b => rock(o, gy, b, 3));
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
