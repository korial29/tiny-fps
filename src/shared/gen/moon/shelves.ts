// The rock shelves of a generated Tranquility's field (the user, 2026-12-18: more platforms at
// different heights, the parkour kept): outcrops of two or three mesas, each a tier over the last,
// stepped (the next rises from the lower top) or apart (a jump across and up), on level ground off
// the lanes. Each comes with its climb, a run-up on the ground and a leap onto each tier in turn,
// sized for half gravity (data.ts) and flown with the real physics by the tests. Red's half, x and
// z as the map's. No DOM, no Node API.
import { leap } from '../../routes/legs';
import type { Draw } from '../random';
import {
  FIELD,
  MESA_DEEP,
  MESA_GAP,
  MESA_GAP_CHANCE,
  MESA_LOW,
  MESA_OFF,
  MESA_RISE,
  MESA_RUN,
  MESA_STEP,
  MESA_SWING,
  MESA_TAKEOFF,
  MESA_WIDE,
  THIRD_TIER,
} from './data';
import type { Mesa, Outcrop, P2 } from './types';

/** The four ways a climb may face, x and z: along +x, -x, +z (away from the rille), -z. */
const WAYS: P2[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

type Fits = (x: number, z: number, reach: number) => boolean;

/**
 * An outcrop drawn about the field, and the circles (x, z, reach) it takes, run-up included;
 * none when `solid` refuses a mesa's or `ground` its run-up's. `lo` is the least z the field
 * starts at; `short`, two tiers only (a crowded field's).
 */
export const outcrop = (
  d: Draw,
  lo: number,
  solid: Fits,
  ground: Fits,
  short = false,
): { o: Outcrop; reach: number[][] } | undefined => {
  const [ux, uz] = d.pick(WAYS);
  const tiers = !short && d.chance(THIRD_TIER) ? 3 : 2;
  // In the climb's frame: `a` along it, `b` across it; the run-up starts at a = 0.
  const parts: { a0: number; a1: number; b0: number; b1: number; y: number }[] = [];
  let [a, b, y] = [MESA_RUN, 0, d.step(MESA_LOW, 0.1)];
  for (let k = 0; k < tiers; k++) {
    const [wide, deep] = [d.step(MESA_WIDE), d.step(MESA_DEEP)];
    // The last tier a little deeper: a leap onto it has room to come down.
    const long = k === tiers - 1 ? deep + 1 : deep;
    const mid = b + (k ? d.step([-MESA_SWING, MESA_SWING]) : 0);
    parts.push({ a0: a, a1: a + long, b0: mid - wide / 2, b1: mid + wide / 2, y });
    const gap = d.chance(MESA_GAP_CHANCE);
    a = a + long + (gap ? d.step(MESA_GAP) : -d.step(MESA_STEP));
    b = mid;
    y += d.step(MESA_RISE, 0.1);
  }
  // Placed: the climb's middle drawn in the field, the frame turned to the climb's way.
  const half = parts.at(-1)!.a1 / 2;
  const [cx, cz] = [d.step([FIELD.x[0], FIELD.x[1]]), d.step([lo, FIELD.z[1]])];
  const at = (p: number, q: number): P2 => [
    cx + (p - half) * ux - q * uz,
    cz + (p - half) * uz + q * ux,
  ];
  const mesas: Mesa[] = parts.map(({ a0, a1, b0, b1, y }) => {
    const [[x0, z0], [x1, z1]] = [at(a0, b0), at(a1, b1)];
    return [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y];
  });
  // What it takes: each mesa's circle, and the run-up's from its start to the first foot.
  const reach = [
    ...mesas.map(([x0, z0, x1, z1]) => [
      (x0 + x1) / 2,
      (z0 + z1) / 2,
      Math.hypot(x1 - x0, z1 - z0) / 2 + 0.5,
    ]),
    [...at(MESA_RUN / 2, parts[0].b0 / 2 + parts[0].b1 / 2), MESA_RUN / 2 + 1],
  ];
  if (!reach.every(([x, z, r], k) => (k < mesas.length ? solid : ground)(x, z, r))) {
    return undefined;
  }
  // The climb: onto the first top from the run-up, then from each top onto the next, each landing
  // on the middle of the part of its top the next tier leaves free.
  const free = (k: number) => {
    const p = parts[k];
    const end = k + 1 < parts.length ? Math.min(parts[k + 1].a0, p.a1) : p.a1;
    return at((p.a0 + end) / 2, (p.b0 + p.b1) / 2);
  };
  const legs = parts.map((p, k) => {
    if (!k) {
      return leap(at(MESA_RUN - MESA_TAKEOFF, (p.b0 + p.b1) / 2), free(0), p.y, { land: true });
    }
    const q = parts[k - 1];
    // The take-off on the lower top, across the two tiers' common width.
    const across = (Math.max(p.b0, q.b0) + Math.min(p.b1, q.b1)) / 2;
    const off = p.a0 < q.a1 ? p.a0 - MESA_OFF[0] : q.a1 - MESA_OFF[1];
    return leap(at(off, across), free(k), p.y, { land: true });
  });
  return { o: { mesas, from: at(0, (parts[0].b0 + parts[0].b1) / 2), legs }, reach };
};
