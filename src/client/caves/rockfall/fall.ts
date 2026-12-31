// How each stone of the heap comes down to its place: thrown out of the bridge, it falls, lands, hops and rolls to where it lies.
import { GROUND } from '../../../shared/caves/outside.data';
import { rng } from '../../../shared/maths/rng';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, turn } from '../../rig';
import type { Quat } from '../../rig';
import { add } from '../dress/shapes';
import { DROP, FALLS, HEAP, SLABS, TINY } from './data';
import { between, stonesOf } from './heap';
import type { Stone } from './heap';

/** One to come down, alone or a handful together. */
export interface Fall {
  at: Vec3;
  r: number;
  /** When it is thrown and where from, how fast down and when it lands; from how far up the heap it rolls. */
  start: number;
  from: Vec3;
  down: number;
  lands: number;
  roll: number;
  about: Vec3;
  spin: number;
}
const G = 9.81;

/** `slab`: when it is heard to land, for the first ones. */
const fallOf = (at: Vec3, r: number, rnd: () => number, slab?: number): Fall => {
  const high = Math.max(0, at[1] - GROUND);
  const down = between(DROP.down, rnd());
  const roll = between(DROP.roll, rnd()) * (r < 0.3 ? 1.6 : 1);
  const from: Vec3 = [
    Math.min(at[0] - roll - 0.1, between(DROP.from.x, rnd())),
    GROUND + Math.max(high + roll + 1, between(DROP.from.y, rnd())),
    at[2] + 0.16 * (HEAP.middle - at[2]) + 0.8 * (rnd() - 0.5),
  ];
  const first = FALLS.blast + 0.02;
  if (slab !== undefined) {
    // From no higher than it has the time to fall.
    const t = slab - first;
    from[1] = Math.min(from[1], at[1] + roll + down * t + 0.5 * G * t * t);
  }
  const h = from[1] - at[1] - roll;
  const time = (Math.sqrt(down * down + 2 * G * h) - down) / G;
  // The ones under the others first.
  const share = Math.min(1, 0.1 + 0.8 * (high / 5.6) + 0.2 * rnd());
  const wanted = slab ?? FALLS.first + (FALLS.shut - FALLS.first) * share;
  const lands = Math.min(FALLS.shut, Math.max(wanted, first + time));
  return {
    ...{ at, r, from, down, roll, lands },
    start: lands - time,
    about: unit([rnd() - 0.5, 0.4 * (rnd() - 0.5), -0.6 - rnd()]),
    spin: between(DROP.spin, rnd()) / (1 + r),
  };
};

/** Those that come down together, in their order: the smallest a handful at a time. */
export const groupsOf = (stones: readonly Stone[]): Stone[][] => {
  const large = stones.filter(s => s.r >= TINY.r);
  const tiny = stones.slice(large.length);
  return [
    ...large.map(s => [s]),
    ...Array.from({ length: Math.ceil(tiny.length / TINY.group) }, (_, k) =>
      tiny.slice(k * TINY.group, (k + 1) * TINY.group),
    ),
  ];
};
let falls: Fall[] | undefined;
/** How each group of them falls, worked out once. */
export const fallsOf = (stones?: readonly Stone[]): Fall[] => {
  const rnd = rng(409);
  return (falls ??= groupsOf(stones ?? stonesOf()).map((g, k) => {
    const at = g.reduce((s, c) => add(s, c.at, 1 / g.length), [0, 0, 0] as Vec3);
    return fallOf(at, g[0].r, rnd, SLABS[k]);
  }));
};

const hop = (t: number, high: number) => {
  const u = t / DROP.hops;
  return u > 0 && u < 1 ? 4 * high * u * (1 - u) : 0;
};

/** Has `q` and `p` turn and move `f` from where it lies to where it is at `t` seconds of the scene; false before it is thrown. */
export const poseAt = (f: Fall, t: number, q: Quat, p: Vec3): boolean => {
  const { at, from, start, lands, roll } = f;
  if (t < start) {
    return false;
  }
  let angle: number;
  if (t < lands) {
    const u = t - start;
    const k = u / (lands - start);
    p[0] = from[0] + (at[0] - roll - from[0]) * k;
    p[1] = from[1] - f.down * u - 0.5 * G * u * u;
    p[2] = from[2] + (at[2] - from[2]) * k;
    angle = -(0.35 + roll + f.spin * (lands - t));
  } else {
    const left = (1 - Math.min(1, (t - lands) / DROP.rolls)) ** 2;
    const high = DROP.hop / (0.7 + f.r);
    p[0] = at[0] - roll * left;
    p[1] = at[1] + roll * left + hop(t - lands, high) + hop(t - lands - DROP.hops, 0.22 * high);
    p[2] = at[2];
    angle = -(0.35 + roll) * left;
  }
  const turned = axis(f.about, angle);
  // Its vertices are where it lies: turned about its own middle.
  const o = turn(turned, at);
  for (let i = 0; i < 4; i++) {
    q[i] = turned[i];
  }
  for (let i = 0; i < 3; i++) {
    p[i] -= o[i];
  }
  return true;
};

/** When it lies still. */
export const stillAt = (f: Fall): number => f.lands + Math.max(DROP.rolls, 2 * DROP.hops);
