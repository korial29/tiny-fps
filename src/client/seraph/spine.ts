// Seraphfall's far-off body (docs/SERAPH.md), which nobody touches: the spine under the back and on
// toward the tail, the pelvis, the arms hanging before the head.
import type { Vec3 } from '../mesh';
import { plume } from './feather';
import { ball, rnd } from './mesh';
import { tube } from '../shape/sweep';
import { bony, old } from './rib';

/**
 * The body on the centre line, drawn only: the spine under the back (seen from the ribcage), then
 * out past the back's tail end to the pelvis, each vertebra a body, a fin and two wings.
 */
export const spine = (o: number[], mid: number, [x0, x1]: number[], high: number) => {
  for (let x = x0 + 1.5; x < x1; x += 2.6) {
    ball(o, [x, high - 1.6, mid], [1.05, 1, 1.5], 4, q => bony(q, 0.7));
  }
  let k = 0;
  for (let x = x0 - 2.4; x > 5; x -= 2.7, k++) {
    const y = high - 1.4 - 0.28 * k;
    const s = 1 + 0.03 * k;
    ball(o, [x, y, mid], [1.1 * s, 1.15 * s, 1.5 * s], 5, q => old(q));
    // Its spine stands through the small of the back, a ridge seen from afar.
    ball(o, [x - 0.3, y + 1.9 * s, mid], [0.9, 1.6, 0.35], 4, q => old(q, 1.1));
    for (const d of [-1, 1]) {
      const from: Vec3 = [x, y, mid + d * 1.2 * s];
      tube(
        o,
        [from, [x - 0.2, y - 0.2, mid + d * 2.4 * s], [x - 0.5, y - 0.7, mid + d * 3.3 * s]],
        i => [0.5 - 0.17 * i, 0.38 - 0.1 * i],
        6,
        q => old(q),
      );
    }
  }
  // The pelvis: the sacrum and the two blades of the hips.
  ball(o, [3, high - 5, mid], [3.4, 2, 3], 6, q => old(q));
  for (const d of [-1, 1]) {
    ball(o, [3.5, high - 5.4, mid + d * 6], [4.6, 3.4, 1.5], 7, q => old(q), [
      [1, 0, 0],
      [0, 0.94, d * 0.34],
      [0, -d * 0.34, 0.94],
    ]);
  }
};

/** The shroud, drawn only: long feathers off the hips, trailing past the tail. */
export const shroud = (o: number[], mid: number, high: number) => {
  for (let i = -4; i <= 4; i++) {
    plume(
      o,
      [5, high - 4.6 - 0.25 * Math.abs(i), mid + i * 2.4],
      [-1, -0.34, i * 0.085],
      44 - 2.2 * Math.abs(i) + 3 * rnd(i, 9),
      4.2,
      i * 0.1,
      0.34,
      16,
      true,
      500 + i,
    );
  }
};
