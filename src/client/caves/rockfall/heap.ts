// The heap as it lies, stone by stone: worked out once, the same on every page.
import { SEALS } from '../../../shared/caves/rockfall';
import { GROUND } from '../../../shared/caves/outside.data';
import { rng } from '../../../shared/maths/rng';
import { cross, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul } from '../../rig';
import type { Quat } from '../../rig';
import { quatOf } from '../../shape/vec';
import type { Tint } from '../data';
import { add } from '../dress/shapes';
import { noise3 } from '../skin';
import { FRONT, HEAP, LOTS, SUNK, TINY } from './data';
import type { Lot } from './data';

/** How high the heap is at (x, z), over the clearing's ground. */
export const heapAt = (x: number, z: number): number => {
  const off = (z - HEAP.middle) / HEAP.half;
  const at = x + HEAP.bulge * off * off + HEAP.ragged * noise3(0, 0, z, 1.1, 17);
  let i = 0;
  while (i < FRONT.length - 2 && at > FRONT[i + 1][0]) {
    i++;
  }
  const [[x0, h0], [x1, h1]] = [FRONT[i], FRONT[i + 1]];
  const h = h0 + (h1 - h0) * Math.max(0, Math.min(1, (at - x0) / (x1 - x0)));
  return h + HEAP.bumps * Math.max(0, Math.min(1, h / 1.6)) * noise3(x, 0, z, 1.5, 61);
};
/** The way out of it there. */
export const outAt = (x: number, z: number): Vec3 =>
  unit([heapAt(x - 0.4, z) - heapAt(x + 0.4, z), 0.8, heapAt(x, z - 0.4) - heapAt(x, z + 0.4)]);
/** Its earth under the stones, a grid of its front. */
export const EARTH = { x: [SEALS.x, 67.4], z: [47.6, 58.4], cell: 0.3 } as const;

export interface Stone {
  /** Its middle where it lies, how it is turned there, its half lengths. */
  at: Vec3;
  q: Quat;
  half: Vec3;
  r: number;
  cuts: number;
  tint: Tint;
  seed: number;
}

export const between = ([a, b]: readonly [number, number], k: number) => a + (b - a) * k;

const lotOf = (lot: Lot, stones: Stone[], rnd: () => number): void => {
  for (let k = 0, tries = 0; k < lot.n && tries < 60 * lot.n; tries++) {
    const r = between(lot.r, rnd() ** 1.4);
    const [x, z] = [between(lot.x, rnd()), between(HEAP.z, rnd())];
    const n = outAt(x, z);
    const at = add([x, GROUND + heapAt(x, z), z], n, -SUNK.stone * r);
    if (
      stones.some(
        s =>
          Math.hypot(s.at[0] - at[0], s.at[1] - at[1], s.at[2] - at[2]) <
          0.8 * lot.close * (s.r + r),
      )
    ) {
      continue;
    }
    // Flat on the heap's front, turned about, then leant any way.
    const about = 6.3 * rnd();
    const side = unit(cross(n, [Math.sin(about), 0.1, Math.cos(about)]));
    const lean = axis(unit([2 * rnd() - 1, 0.01, 2 * rnd() - 1]), lot.tilt * (rnd() - 0.5));
    const thick = () => r * (0.85 + 0.3 * rnd());
    stones.push({
      at,
      q: mul(quatOf([side, n, cross(n, side)]), lean),
      half: [r, lot.flat[0] * thick(), lot.flat[1] * thick()],
      r,
      cuts: lot.cuts,
      tint: lot.tints[Math.floor(rnd() * lot.tints.length)],
      seed: Math.floor(rnd() * 1e6),
    });
    k++;
  }
};

/** The stones as they lie, the slabs first, the lowest of them ahead; the smallest last, by the place they lie in. */
export const stonesOf = (): Stone[] => {
  const rnd = rng(2031);
  const stones: Stone[] = [];
  LOTS.forEach(lot => lotOf(lot, stones, rnd));
  const [slabs, tiny] = [LOTS[0].r[0], TINY.r];
  return [
    ...stones.filter(s => s.r >= slabs).sort((a, b) => a.at[1] - b.at[1]),
    ...stones.filter(s => s.r < slabs && s.r >= tiny),
    ...stones.filter(s => s.r < tiny).sort((a, b) => a.at[2] - b.at[2]),
  ];
};
