// The Dreadnought's front plates torn off it (docs/DREADNOUGHT.md): each on its hull till it goes, then
// flying, then lying there. Drawn only.
import { drift } from '../../dictator/acts/life';
import { flown, level } from '../../boss/debris';
import type { Debris } from '../../boss/debris';
import { add } from '../../mesh';
import { turn } from '../../rig';
import { JOINT as J } from '../data/joints';
import { tornAt } from '../draw';
import { carried } from '../pose';
import type { Posed } from '../pose';
import { TORN } from './data';

/** A plate off it: which (draw.ts torn()). */
export interface Plate extends Debris {
  plate: number;
}

/** The three as the blow comes, still on it. */
export const loosened = (floor: number): Plate[] =>
  TORN.after.map((_, plate) => ({
    ...{ plate, at: [0, 0, 0], rot: [0, 0, 0, 1], v: [0, 0, 0], spin: [0, 0, 0], floor },
  }));

/** `t` seconds after the blow, `dt` on, its joints at `s`. */
export const shedOn = (plates: Plate[], t: number, dt: number, s: Posed): void => {
  for (const o of plates) {
    if (o.t !== undefined) {
      continue;
    }
    o.at = carried(s, J.HULL, tornAt(o.plate));
    o.rot = s.rot[J.HULL];
    if (t >= TORN.after[o.plate]) {
      const [x, y, z] = TORN.cast[o.plate];
      o.v = add([0, y, 0], turn(s.rot[J.HULL], [x, 0, -z]));
      const n = (i: number) => TORN.spin * (0.5 + drift(i + 4 * o.plate, 131, 1.3));
      o.spin = [n(0), n(1), 0.6 * n(2)];
      o.t = 0;
    }
  }
  // Settled, it lies on its face.
  flown(plates, dt, TORN, (q, d) => {
    const face = turn(q, [0, 0, 1]);
    // Its face straight up or down: one of its edges level brings it there.
    const flat = Math.abs(face[1]) > 0.98;
    return flat ? q : level(level(q, turn(q, [1, 0, 0]), d), turn(q, [0, 1, 0]), d);
  });
};
