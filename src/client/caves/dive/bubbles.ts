// The bubbles that rise from the drowned tunnel's bed, in strings, each by the time alone: nothing is kept from a frame
// to the next. Only an eye in the water sees them.
import { hash } from '../../../shared/caves/layout';
import { dress, place, smooth } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { drowned } from '../flow/stretch';
import { BUBBLE, VENTS } from './data';

const UPRIGHT: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
/** A round drop of its own light (layer -2). */
const DROP = dress(
  smooth(
    [
      [0, -1],
      [0.8, -0.6],
      [0.8, 0.6],
      [0, 1],
    ],
    6,
  ),
  [1, 1, 1],
);
for (let i = 8; i < DROP.length; i += 10) {
  DROP[i] = -2;
}

export const createBubbles = () => {
  // The numbers of each of a string's, once: a vent's row of [start, size, turn].
  const own = VENTS.map((_, v) =>
    Array.from({ length: BUBBLE.n }, (__, k) => [1, 2, 3].map(m => hash(v, 9 * k + m, 95))),
  );
  return (out: Out, eye: Vec3, t: number) => {
    if (!drowned(eye)) {
      return;
    }
    VENTS.forEach(({ at: [x, y, z], high }, v) => {
      if (Math.hypot(x - eye[0], z - eye[2]) > BUBBLE.far) {
        return;
      }
      for (const [start, size, turn] of own[v]) {
        const [lo, hi] = BUBBLE.r;
        const r = lo + (hi - lo) * size ** 2;
        // The larger the faster; they part from one another on the way up.
        const up = ((t * BUBBLE.rise * (0.7 + 0.6 * size)) / high + start) % 1;
        const sway = BUBBLE.sway * (0.3 + up);
        const e = 6.283 * turn + 2.6 * t * (0.7 + 0.6 * turn);
        const p: Vec3 = [
          x + sway * Math.sin(e) + 0.3 * (turn - 0.5),
          y + up * high,
          z + sway * Math.cos(1.3 * e) + 0.3 * (start - 0.5),
        ];
        const k = Math.min(1, 8 * up, 8 * (1 - up));
        // Flattened by the water it pushes.
        place(out, DROP, p, UPRIGHT, [0, 0, 0], [r * k, r * k * 0.8, r * k], [...BUBBLE.color]);
      }
    });
  };
};
