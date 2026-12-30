// The halberd let go of as a guard goes down: it falls from where his hands had it, topples, and lies flat on the floor by
// him, pushed off his body. Its two ends are followed, by steps of a set length. Drawing only: nobody picks it up.
import type { PlayerState } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import { arc } from '../body/reach';
import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, turn } from '../rig';
import type { Quat, solve } from '../rig';
import type { Runner } from '../soldier/types';
import type { Bearing } from './bearing';
import { DROP } from './data/drop';

export interface Dropped {
  /** Its two ends, near its butt and at its blade; where they were a step before. */
  ends: Vec3[];
  was: Vec3[];
  q: Quat;
  /** Time not stepped yet, how long it has fallen, and whether it lies still. */
  owed: number;
  t: number;
  still: boolean;
  /** How many times each end has come down on the floor. */
  knocks: [number, number];
}

/** An end (0 its butt, 1 its blade) coming down on the floor at `at`, at `speed` m/s, for the `nth` time from 0. */
type Knock = (at: Vec3, end: number, speed: number, nth: number) => void;
let heard: Knock | undefined;
/** Tells `f`, and it alone from now on, of every knock on the floor (sfx/halberd/). */
export const hearDrops = (f: Knock): void => void (heard = f);
/** A fall slower than this lies on the floor rather than knocks on it, m/s: a step's pull is 0.04. */
const KNOCK = 0.5;

/** The ends of a halberd whose butt is at `at`, turned `q`. */
export const endsOf = (at: Vec3, q: Quat): Vec3[] =>
  DROP.ends.map(h => add(at, turn(q, [0, h, 0])));
const LONG = DROP.ends[1] - DROP.ends[0];

/** Out of the hands of `r`, at the speed they had it, away from him. */
export const letGo = (b: Bearing, r: Runner, p: PlayerState): Dropped => {
  const ends = endsOf(b.at, b.q);
  const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  // Off to the side its blade is on, and ahead of him; no two falls alike.
  const way = sub(ends[1], ends[0]);
  const side = way[0] * c - way[2] * s < 0 ? -1 : 1;
  const odd = 0.8 + 0.4 * ((((p.id * 0.618 + r.t * 0.37) % 1) + 1) % 1);
  const was = ends.map((e, i) => {
    const v = b.was ? mix([0, 0, 0], sub(e, b.was[i]), 60 * DROP.keeps) : [0, 0, 0];
    const [x, z] = [side * DROP.aside[i] * odd, DROP.ahead[i]];
    const own = [v[0] + x * c - z * s, v[1] + DROP.up[i], v[2] - x * s - z * c];
    return e.map((q, k) => q - own[k] * DROP.step) as Vec3;
  });
  return { ends, was, q: b.q, owed: 0, t: 0, still: false, knocks: [0, 0] };
};

/** The bones it is pushed off: each from one joint to another, and how thick he is there. */
const BONES: readonly (readonly [a: number, b: number, r: number])[] = [
  [J.PELVIS, J.CHEST, 0.24],
  [J.CHEST, J.HEAD, 0.2],
  [J.THIGH_L, J.SHIN_L, 0.15],
  [J.SHIN_L, J.TOE_L, 0.12],
  [J.THIGH_R, J.SHIN_R, 0.15],
  [J.SHIN_R, J.TOE_R, 0.12],
  [J.ARM_L, J.FOREARM_L, 0.13],
  [J.FOREARM_L, J.HAND_L, 0.1],
  [J.ARM_R, J.FOREARM_R, 0.13],
  [J.FOREARM_R, J.HAND_R, 0.1],
];

/** Where two segments are nearest: the share along each. */
const nearest = (a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3): [number, number] => {
  const [u, v, w] = [sub(a1, a0), sub(b1, b0), sub(a0, b0)];
  const [a, b, c, d, e] = [dot(u, u), dot(u, v), dot(v, v), dot(u, w), dot(v, w)];
  const hold = (x: number) => Math.min(Math.max(x, 0), 1);
  const den = a * c - b * b;
  const s = den > 1e-9 ? hold((b * e - c * d) / den) : 0;
  const t = hold((b * s + e) / (c || 1));
  return [hold((b * t - d) / (a || 1)), t];
};

type Solved = ReturnType<typeof solve>;

/** Pushes it off his body as it is drawn, aside over the floor, no faster than a body shoves it. */
const shove = (d: Dropped, s: Solved): void => {
  const [a, b] = d.ends;
  for (const [i, j, r] of BONES) {
    const [k, m] = nearest(a, b, s.pos[i], s.pos[j]);
    const off = sub(mix(a, b, k), mix(s.pos[i], s.pos[j], m));
    if (dot(off, off) >= r * r) {
      continue;
    }
    // Aside, never along its own line, to the side of him it is on: straight over him, to the one it already leans to.
    const line = sub(b, a);
    const aside = unit(cross(line, [0, 1, 0]));
    const to = dot(aside, off) < 0 ? -1 : 1;
    const n = aside.map(q => q * to) as Vec3;
    const by = Math.min(r - Math.hypot(...off), DROP.shoved * DROP.step);
    [1 - k, k].forEach((w, e) => {
      for (const c of [0, 2]) {
        // Moved, not thrown: it keeps the speed it had.
        const go = n[c] * by * (0.35 + w);
        d.ends[e][c] += go;
        d.was[e][c] += go;
      }
    });
  }
};

/** One step of its fall, over a floor at `floors` under each end. */
const step = (d: Dropped, floors: number[], s?: Solved): void => {
  const h = DROP.step;
  let most = 0;
  const y = turn(d.q, [0, 1, 0]);
  const x = turn(d.q, [1, 0, 0]);
  // How far under the shaft's line its blade reaches, or its beak.
  const low = [DROP.low[0], Math.max(DROP.low[1], -x[1] * DROP.blade, x[1] * DROP.beak)];
  d.ends.forEach((e, i) => {
    const down = e[1] <= floors[i] + low[i] + 0.002;
    const keep = down ? Math.exp(-DROP.rubs * h) : 1;
    for (let c = 0; c < 3; c++) {
      const v = (e[c] - d.was[i][c]) * (c === 1 ? 1 : keep);
      d.was[i][c] = e[c];
      e[c] += v - (c === 1 ? DROP.g * h * h : 0);
      most = Math.max(most, Math.abs(e[c] - d.was[i][c]) / h);
    }
  });
  if (s && d.t > DROP.clear) {
    shove(d, s);
  }
  for (let n = 0; n < 4; n++) {
    const v = sub(d.ends[1], d.ends[0]);
    const l = Math.hypot(...v);
    // The blade's end is the heavier.
    DROP.gives.forEach((w, i) => {
      const k = ((i ? -1 : 1) * w * (l - LONG)) / l;
      v.forEach((q, c) => (d.ends[i][c] += q * k));
    });
    d.ends.forEach((e, i) => {
      const f = floors[i] + low[i];
      if (e[1] < f) {
        const v0 = e[1] - d.was[i][1];
        e[1] = f;
        if (-v0 / h > KNOCK) {
          heard?.([...e], i, -v0 / h, d.knocks[i]++);
        }
        // It rings off the floor once or twice.
        d.was[i][1] = f + Math.min(v0, 0) * DROP.bounce;
      }
    });
  }
  const now = unit(sub(d.ends[1], d.ends[0]));
  d.q = mul(arc(y, now), d.q);
  // Its blade falls over onto its flat as it comes down.
  const over = turn(d.q, [1, 0, 0]);
  const near = 1 - Math.min(Math.max((d.ends[1][1] - floors[1] - low[1]) / 0.3, 0), 1);
  const z = turn(d.q, [0, 0, 1]);
  const tip = Math.atan2(over[1], Math.abs(z[1]) + 1e-6) * Math.sign(z[1] || 1);
  d.q = mul(axis(now, 0), mul(d.q, axis([0, 1, 0], tip * near * (1 - Math.exp(-DROP.flat * h)))));
  d.t += h;
  d.still = d.t > DROP.least && most < 0.02 && near > 0.99 && Math.abs(tip) < 0.01;
};

/** The floor under `e`, or `y` where the world has none near. */
const under = (e: Vec3, y: number, world?: World): number => {
  if (!world) {
    return y;
  }
  const d = ray(world, [e[0], Math.max(e[1], y) + 0.3, e[2]], [0, -1, 0], 4);
  return d > 0 && d < 4 ? Math.max(e[1], y) + 0.3 - d : y;
};

/** It falls on for `dt` seconds, clear of the body `s` as last drawn. */
export const fallOn = (
  d: Dropped,
  s: Solved | undefined,
  dt: number,
  p: PlayerState,
  world?: World,
): void => {
  if (d.still && d.t > DROP.most) {
    return;
  }
  d.owed = Math.min(d.owed + dt, 0.1);
  const floors = d.ends.map(e => under(e, p.y, world));
  while (d.owed >= DROP.step) {
    d.owed -= DROP.step;
    step(d, floors, s);
  }
};

/** Where its butt is, and its turn, sunk by `sink` as his body is. */
export const lies = (d: Dropped, sink: number): [Vec3, Quat] => {
  const at = sub(d.ends[0], turn(d.q, [0, DROP.ends[0], 0]));
  return [[at[0], at[1] - sink, at[2]], d.q];
};
