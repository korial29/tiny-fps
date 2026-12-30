import { TAU } from '../../shared/physics';
import { add, cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Ring } from './fingers';
import {
  CLAW_DROP,
  CLAW_RINGS,
  CLAW_STRAIGHT,
  CLAW_TURN,
  NAIL,
  NAIL_AT,
  NAIL_HAIR,
  NAIL_LONG,
  NAIL_RINGS,
  NAIL_RISE,
  NAIL_SIDES,
  NAIL_TAPER,
  NAIL_WIDE,
} from './data/glove';
import { along } from './reach';

/** A fingertip a nail or a claw grows on: its last joint, the last bone's way, across and out of its back, its half thickness. */
export interface Tip {
  j2: Vec3;
  d: Vec3;
  x: Vec3;
  y: Vec3;
  r: number;
}

/** The Hunter's nail's rings: `bed` metres on the finger, `free` past its tip, hooked `hook`, `slim` wide. */
export const nailRings = (
  { j2, d, x, y, r }: Tip,
  l3: number,
  bed: number,
  free: number,
  hook: number,
  slim: number,
): Ring[] =>
  NAIL_RINGS.map(([k, wide, thick]): Ring => {
    // `k` runs 0 to 1 over the nail's bed, the finger's own taper under it, then 1 to 2 past the tip.
    const out = Math.max(k - 1, 0);
    const c = add(
      along(j2, d, l3 - bed + bed * Math.min(k, 1) + free * out),
      y.map(
        v => v * (r * (0.5 - NAIL_TAPER * Math.min(k, 1)) - free * NAIL.curve * hook * out * out),
      ) as Vec3,
    );
    const t = unit(add(d, y.map(v => -v * 2 * NAIL.curve * hook * out) as Vec3));
    const b = unit(cross(t, x));
    return [c, x.map(v => v * r * wide * slim) as Vec3, b.map(v => v * r * thick * slim) as Vec3];
  });

/** A claw's rings, `length` metres from `from` along the last bone and `up` (of `r`) on its back, hooked `hook`, `slim` wide. */
export const clawRings = (
  { j2, d, x, y, r }: Tip,
  from: number,
  up: number,
  length: number,
  hook: number,
  slim: number,
): Ring[] =>
  CLAW_RINGS.map(([k, w]): Ring => {
    const c = add(
      // On the finger's own axis, from just before its tip: one line from the finger into the claw.
      along(j2, d, from + length * k * (1 - CLAW_STRAIGHT * (hook - 1) * k)),
      y.map(v => v * (r * up - length * CLAW_DROP * hook * k * k)) as Vec3,
    );
    const t = unit(add(d, y.map(v => -v * CLAW_TURN * hook * k) as Vec3));
    const b = unit(cross(t, x));
    const wide = r * w * slim;
    return [c, x.map(v => v * wide) as Vec3, b.map(v => v * wide) as Vec3];
  });

/** A man's nail, through `put`: an oval on the back of the last phalanx (`l3` long), toward its tip, a hair out of it. */
export const ovalNail = ({ j2, d, x, y, r }: Tip, l3: number, put: (p: Vec3, n: Vec3) => void) => {
  const c = add(along(j2, d, l3 * NAIL_AT), y.map(v => v * (r * NAIL_RISE + NAIL_HAIR)) as Vec3);
  const rim = (k: number): Vec3 =>
    add(
      c,
      add(
        x.map(v => v * r * NAIL_WIDE * Math.cos((k * TAU) / NAIL_SIDES)) as Vec3,
        d.map(v => v * NAIL_LONG * Math.sin((k * TAU) / NAIL_SIDES)) as Vec3,
      ),
    );
  for (let k = 0; k < NAIL_SIDES; k++) {
    for (const q of [c, rim(k), rim(k + 1)]) {
      put(q, y);
    }
  }
};
