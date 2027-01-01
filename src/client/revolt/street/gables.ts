// The walls where a tower turns its round corner away from what one stands on: a roof's or a yard's edge stops a
// body there on a plane nobody would see (the user, 2027-01-01: "the collision boxes, which sometimes stick out").
// Brick gables left of the houses that stood there, a coping over them, toothed where the next floor was.
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block } from '../../shape/rounded';
import { slab } from '../../yard/kit';
import { dice } from '../kit';
import type { Site } from '../kit';

/** The plane (its axis and where), the side its back is on, from, to along it, its foot, its height. */
type Gable = readonly [0 | 2, number, 1 | -1, number, number, number, number];
export const GABLES: readonly Gable[] = [
  // The station street's roofs against the towers behind them.
  [0, -32, -1, -27.2, -19.5, 5.4, 3],
  [0, 32, 1, -27.2, -19.5, 5.8, 3],
  [2, -31, -1, -29.8, -26, 5.4, 2.7],
  [2, -31, -1, 26, 29.8, 5.8, 2.7],
  // The roofs behind the shopping street.
  [0, -44, -1, -19.5, -14.4, 5.4, 2.8],
  [2, -19.5, -1, -42, -36.5, 5.4, 2.8],
  // The garrison's yard.
  [0, -14, -1, 30.8, 44, 0, 3.05],
  [0, 14, 1, 30.8, 44, 0, 3.05],
];
const DEEP = 0.24;

export const gables = (s: Site) => {
  GABLES.forEach(([axis, at, out, a, b, y, h], i) => {
    const wall = s.of(ARCH.WALL, y === 0 ? 'base' : 'west', 0.85);
    const stone = s.of(ARCH.PODIUM, 'far', 0.9);
    const back = at + out * DEEP;
    const lip = at - out * 0.05;
    const on = (p: number, u: number, v: number): Vec3 => (axis === 0 ? [p, v, u] : [u, v, p]);
    const [p0, p1] = [Math.min(at, back), Math.max(at, back)];
    block(wall, on(p0, a, y), on(p1, b, y + h), 0.04, 0.04);
    const [q0, q1] = [Math.min(lip, back), Math.max(lip, back)];
    // Its coping, a stone at a time, one or two gone.
    const d = dice(i + 640);
    for (let u = a; u < b - 0.3; u += 0.92) {
      if (d() > 0.12) {
        block(
          stone,
          on(q0, u + 0.01, y + h),
          on(q1, Math.min(b, u + 0.9), y + h + 0.1),
          0.04,
          0.03,
        );
      }
    }
    slab(stone, on(q0 + 0.02, a, y), on(q1 - 0.02, b, y + 0.16), 0.02);
  });
};
