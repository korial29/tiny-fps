// The landing barges drawn each frame (docs/ASSAULT.md "The barges"): each kit built once per
// level of detail in the model's frame (data.ts) and placed where motion.ts has the barge at the
// round's clock, its ramp turned about the hinge, its turrets sweeping, its ramp cables stretched.
// Brought by the landing's map's chunk (beachhead/index.ts, Decor.barges), never the main entry.
import { LEAD_TICKS } from '../../../shared/assault';
import { TICK_HZ } from '../../../shared/constants/core';
import type { WorldDef } from '../../../shared/world';
import { basis, place, segment, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { quatOf } from '../../shape/vec';
import { ORIGIN, mesh } from '../../render/store';
import type { Pieces } from '../../render/store';
import type { Out } from '../../verts';
import { LOD_MID, LOD_NEAR, NUMBERS, PAINT, PIVOT, RAMP, TURRET, WINCH } from './data';
import { hull, numbers, sheave } from './hull';
import type { LaneState } from '../../../shared/assault/lanes';
import type { LeaderScene } from '../leader/figure';
import { leaderKit } from '../leader/kit';
import { barges } from './motion';
import type { BargePose } from './motion';
import { corner, ramp } from './ramp';
import { drum, stern, turret, turretAt } from './stern';

/** What a barge is drawn with at a level of detail: the hull with its stern, the ramp, a turret. */
interface Kit {
  hull: number[];
  ramp: number[];
  turret: number[];
}

const kits = new Map<Lod, Kit>();
const plates = new Map<number, number[]>();

/** The kit at level `lod`, built on first use. */
export const kitOf = (lod: Lod): Kit => {
  let k = kits.get(lod);
  if (!k) {
    const [h, r, t]: number[][] = [[], [], []];
    hull(h, lod);
    stern(h, lod);
    // The cables from the bow's sheaves back to the winches: they do not move.
    for (const s of lod ? [-1, 1] : []) {
      segment(
        h,
        solid(lod, 1, [1, 1], [0, 0]),
        sheave(s),
        drum(s),
        [0, 1, 0],
        1,
        WINCH.cable,
        PAINT.cable,
      );
    }
    ramp(r, lod);
    turret(t, lod);
    k = { hull: h, ramp: r, turret: t };
    kits.set(lod, k);
  }
  return k;
};

/** The numbers of lane `k`'s barge, built on first use. */
const plateOf = (k: number) => {
  let v = plates.get(k);
  if (!v) {
    v = [];
    numbers(v, NUMBERS.first + k);
    plates.set(k, v);
  }
  return v;
};

/** The model's axes as the world's: what the store keeps, turned when placed. */
const STRAIGHT: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** A rigid part as a piece of the store (store.ts): written there once, under `key`. */
const stored = (key: string, src: number[]) =>
  mesh(`barge ${key}`, o => place(o, src, ORIGIN, STRAIGHT, [0, 0, 0], 1));

/**
 * Builds every kit and writes it to the store now: in the match's load, not in the frame a barge
 * first shows (the 2026-12-19 rule; about 50 ms for the three levels).
 */
export const warmBarges = (lanes: number) => {
  for (const lod of [0, 1, 2] as Lod[]) {
    const k = kitOf(lod);
    stored(`hull ${lod}`, k.hull);
    stored(`ramp ${lod}`, k.ramp);
    stored(`turret ${lod}`, k.turret);
    for (let n = 0; n < lanes && lod > 0; n++) {
      stored(`plate ${n} ${lod}`, plateOf(n));
    }
  }
};

/** A barge's axes in the world and the world place of a point of its model. */
export const frameOf = (p: BargePose) => {
  const axes = basis(p.yaw, p.pitch, p.roll);
  const [r, u, f] = axes;
  const world = ([x, y, z]: Vec3): Vec3 =>
    [0, 1, 2].map(i => p.at[i] + r[i] * x + u[i] * y - f[i] * (z - PIVOT)) as Vec3;
  return { axes, world };
};

/** The ramp's axes in the world, turned `a` forward from upright about the barge's x axis. */
const rampAxes = ([r, u, f]: Vec3[], a: number): [Vec3, Vec3, Vec3] => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [
    r,
    [0, 1, 2].map(i => u[i] * c + f[i] * s) as Vec3,
    [0, 1, 2].map(i => -u[i] * s + f[i] * c) as Vec3,
  ];
};

/**
 * One barge at level `lod`, `s` seconds into the round: its rigid parts as pieces of the store
 * (built on the GPU once, placed by a turn: store.ts) when `pieces` is given, else into `out`;
 * the cables, stretched each frame, into `out`.
 */
const one = (out: Out, p: BargePose, lod: Lod, s: number, pieces?: Pieces) => {
  const kit = kitOf(lod);
  const { axes, world } = frameOf(p);
  const [r, u, f] = axes;
  const put = (key: string, src: number[], at: Vec3, ax: Vec3[]) =>
    pieces
      ? pieces.push({ m: stored(`${key} ${lod}`, src), q: quatOf(ax), t: at, k: 1 })
      : place(out, src, at, ax, [0, 0, 0], 1);
  const bow = world([0, 0, 0]);
  put('hull', kit.hull, bow, axes);
  if (lod > 0) {
    put(`plate ${p.lane}`, plateOf(p.lane), bow, axes);
  }
  const hinge = world(RAMP.hinge);
  const ra = rampAxes(axes, p.ramp);
  put('ramp', kit.ramp, hinge, ra);
  for (const side of [-1, 1]) {
    // The turret sweeps its arc, each its own way.
    const a = TURRET.swing * Math.sin((2 * Math.PI * s) / TURRET.sweep + side * 1.3 + p.lane);
    const [c, sn] = [Math.cos(a), Math.sin(a)];
    const tf = [0, 1, 2].map(i => f[i] * c + r[i] * sn) as Vec3;
    const tr = [0, 1, 2].map(i => r[i] * c - f[i] * sn) as Vec3;
    put('turret', kit.turret, world(turretAt(side)), [tr, u, tf]);
    if (!lod) {
      continue;
    }
    // The cable from the ramp's top corner over the sheave.
    const k = corner(side);
    const tip = [0, 1, 2].map(
      i => hinge[i] + ra[0][i] * k[0] + ra[1][i] * k[1] - ra[2][i] * k[2],
    ) as Vec3;
    segment(
      out,
      solid(lod, 1, [1, 1], [0, 0]),
      tip,
      world(sheave(side)),
      u,
      1,
      WINCH.cable,
      PAINT.cable,
    );
  }
};

/** How far ahead of the clock it is given the drawn clock may run, ticks, and how fast it falls back. */
const LEAD = 60;
const CATCH = 0.85;

/**
 * The drawer of the map's barges: each frame, at the round's tick `t` (fractional; undefined: none
 * drawn) with the lanes' `times` and the frame's time `now` (s), those in front of the eye at their level of detail. A
 * clock that steps back a little (the own barge's predicted clock handing over to the others' at
 * the grounding) is not followed back: the drawn one runs on, a little slower, until it meets it.
 */
export const bargeDrawer = (def: Pick<WorldDef, 'assault'>) => {
  const lanes = def.assault?.barges ?? [];
  let [last, then] = [-Infinity, 0];
  /** The tick the leader's barge backed off at, which tells it once another has set out on its lane. */
  let gone: number | undefined;
  return (
    out: Out,
    eye: Vec3,
    fwd: Vec3,
    t: number | undefined,
    now: number,
    pieces?: Pieces,
    times?: readonly LaneState[],
    holder?: number,
    leader?: LeaderScene,
  ) => {
    if (t === undefined || !lanes.length) {
      return;
    }
    const step = Math.max(0, Math.min(6, (now - then) * TICK_HZ));
    then = now;
    const drawn = t >= last || last - t > LEAD ? t : Math.max(t, last + step * CATCH);
    last = drawn;
    const led = leader && times?.[leader.lane];
    gone = led?.start === LEAD_TICKS ? led.off : gone;
    for (const p of barges(lanes, drawn, times, holder)) {
      const v = [p.at[0] - eye[0], p.at[1] - eye[1], p.at[2] - eye[2]];
      // Behind the eye by more than a barge's length: not seen.
      if (v[0] * fwd[0] + v[1] * fwd[1] + v[2] * fwd[2] < -14) {
        continue;
      }
      const d = Math.hypot(v[0], v[1], v[2]);
      if (
        leader?.lane === p.lane &&
        (p.start === LEAD_TICKS || (p.nth === 1 && led && led.was === gone))
      ) {
        leaderKit.draw?.(out, leader, frameOf(p), drawn, eye, pieces);
      }
      one(out, p, d < LOD_NEAR ? 2 : d < LOD_MID ? 1 : 0, drawn / TICK_HZ, pieces);
    }
  };
};
