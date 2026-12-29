// The three ships as the tests of their moving parts have them: their makers, their hulls' sections, all their engines sweep.
import { ROLE } from '../src/shared/kit';
import { HULL, RAMP_Y, RAMP_Z } from '../src/shared/tactics/dropship/data';
import type { Kind } from '../src/client/dropship/fleet';
import {
  HULL as HYOKO_HULL,
  LEG as HYOKO_LEG,
  POD as HYOKO_POD,
} from '../src/client/dropship/hyoko/data';
import { housings as hyokoHousings } from '../src/client/dropship/hyoko/leg';
import { HYOKO } from '../src/client/dropship/hyoko/model';
import { HULL as KRIGARE_HULL, LEG as KRIGARE_LEG } from '../src/client/dropship/krigare/data';
import { housings as krigareHousings } from '../src/client/dropship/krigare/leg';
import { KRIGARE } from '../src/client/dropship/krigare/model';
import { housings } from '../src/client/dropship/leg';
import type { LegPlace, Legs } from '../src/client/dropship/legs';
import { TERRAN } from '../src/client/dropship/model';
import { PIVOT_Y, podFrames } from '../src/client/dropship/pods';
import { rampAxes } from '../src/client/dropship/ramp';
import { STRIDE, place } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';

export const PAINT = [0, 0, 1];
export const KINDS = [
  {
    name: 'Terran',
    role: ROLE.MARINE,
    kind: TERRAN,
    hull: HULL,
    housings,
    /** What a thigh turns through: how far from the hip's middle (z), how far round it. */
    slot: { z: [0.27, 0.45], r: [0.14, 0.2] },
    /** Past the yoke's inner edge, `x` across and `w` toward the arm from the pivot. */
    yoke: (x: number, w: number) => Math.hypot(x, w) > 1.3,
  },
  {
    name: 'Krigare',
    role: ROLE.HUNTER,
    kind: KRIGARE,
    hull: KRIGARE_HULL,
    housings: krigareHousings,
    slot: { z: [0, KRIGARE_LEG.thigh.w[0] + 0.02], r: [0, 0.27] },
    yoke: (x: number, w: number) =>
      Math.max(Math.abs(x), w, (Math.abs(x) + w) / Math.SQRT2) > 1.415,
  },
  {
    name: 'Hyoko',
    role: ROLE.NINJA,
    kind: HYOKO,
    hull: HYOKO_HULL,
    housings: hyokoHousings,
    slot: { z: [0, HYOKO_LEG.thigh.w[0] + 0.02], r: [0, 0.22] },
    /** No yoke: a blade and the hull each side of it, the beam that holds the blade past it. */
    yoke: (x: number, w: number) => Math.abs(x) > HYOKO_POD.reach + 0.005 || w > 1.55,
  },
];

/** Its triangles' corners, middles and edges' middles. */
export const pointsOf = (v: readonly number[]): Vec3[] => {
  const out: Vec3[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3));
    const mix = (w: number[]) => [0, 1, 2].map(d => t.reduce((s, p, k) => s + w[k] * p[d], 0));
    for (const w of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [0.5, 0.5, 0],
      [0, 0.5, 0.5],
      [0.5, 0, 0.5],
      [1 / 3, 1 / 3, 1 / 3],
    ]) {
      out.push(mix(w) as Vec3);
    }
  }
  return out;
};

/** The legs' points in the ship's space, a piece at a time. */
export const legsPoints = (legs: Legs, places: readonly LegPlace[]) =>
  places.map(({ piece, at, axes: [x, y, z] }) => {
    const out: number[] = [];
    place(out, legs.pieces[piece], at, [x, y, z.map(v => -v) as Vec3], [0, 0, 0], 1);
    return { piece, points: pointsOf(out) };
  });

/** Inside the hull's section round z -1.95 and 1.95, all one from its rear to past the front legs. */
export const inHull = (hull: (typeof KINDS)[number]['hull']) => {
  const [, ...at] = hull[0];
  const half = Array.from({ length: at.length / 2 }, (_, i) => [at[2 * i], at[2 * i + 1]]);
  const top = half.length - 1;
  return ([x, y]: Vec3) => {
    const u = Math.abs(x);
    if (y <= half[0][1] || y >= half[top][1]) {
      return false;
    }
    const i = half.findIndex((_, k) => k < top && y >= half[k][1] && y < half[k + 1][1]);
    const [[a, b], [c, d]] = [half[i], half[i + 1]];
    return u < a + ((c - a) * (y - b)) / (d - b) - 0.02;
  };
};

/** Within what the right engines sweep, turned about their pivots any way at all: a pod's reach for each x. */
export const inPods = (kind: Kind) => {
  const each: number[][] = podFrames().map(() => []);
  kind.pods([], 3, PAINT, each);
  const swept = podFrames().flatMap(({ c }, i) => {
    if (c[0] < 0) {
      return [];
    }
    const reach = new Map<number, number>();
    for (const [x, y, z] of pointsOf(each[i])) {
      const b = Math.round(x * 10);
      reach.set(b, Math.max(reach.get(b) ?? 0, Math.hypot(y - PIVOT_Y, z - c[2])));
    }
    return [{ z: c[2], reach }];
  });
  return ([x, y, z]: Vec3) =>
    swept.some(
      p => Math.hypot(y - PIVOT_Y, z - p.z) < (p.reach.get(Math.round(x * 10)) ?? 0) - 1e-3,
    );
};

/** How far forward the ramp comes, `k` of the way down. */
export const rampFront = (kind: Kind, k: number) => {
  const ramp: number[] = [];
  kind.ramp(ramp, 3, PAINT);
  const [y, z] = rampAxes(k);
  const out: number[] = [];
  place(out, ramp, [0, RAMP_Y, RAMP_Z], [[1, 0, 0], y, z.map(v => -v) as Vec3], [0, 0, 0], 1);
  return pointsOf(out).reduce((m, p) => Math.min(m, p[2]), Infinity);
};
