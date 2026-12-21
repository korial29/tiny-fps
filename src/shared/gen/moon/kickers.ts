// The jump ramps of a generated Tranquility (the user, 2026-12-21), red's half: the hand-made
// map's (moon/cracks.ts KICKERS), a slight rise to a crack's edge that a runner or a rover flies
// it off. Placed last, over the field and the rift as they are drawn, on draws of their own: the
// rest of a seed's map does not depend on them. No DOM, no Node API.
import { S } from '../../moon/cracks';
import { rampsOf } from '../../moon/rift';
import type { Rift } from '../../moon/rift';
import { draws } from '../random';
import {
  BASE_KEEP,
  RAMP_LANE,
  RAMPS,
  RAMP_APART,
  RAMP_DRAWS,
  RAMP_EDGE,
  RAMP_JUMP,
  RAMP_LAND,
  RAMP_RUN,
  RAMP_SEED,
  RAMP_VOID,
} from './data';
import { reachOf } from './field';
import { under } from './ground';
import type { Field, P2, Rille } from './types';

/** The ground's lattice, m (relief.ts): a ramp's level top is two of its nodes, 4 m apart. */
const CELL = 4;
/** A node this near level ground would tilt it (the lattice's diagonal). */
const LEVEL = 5.7;
/** The lines along a ramp whose edge and void are looked at, m from its middle. */
const LINES = [-1, -0.5, 0, 0.5, 1];
/** The ways a ramp faces, along the lattice: askew to it, its top would be a peak. */
const WAYS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

type Box = readonly number[];
/** A ramp (RiftSpec.kickers) and the rectangle levelled along its flight. */
interface Placed {
  k: number[];
  way: Box;
}
/** The length of (a, b): Math.hypot rounds differently from one engine to the next. */
const far = (a: number, b: number) => Math.sqrt(a * a + b * b);
/** The gap between two rectangles x0, z0, x1, z1 (a point: x, z, x, z); 0 where they meet. */
const between = (a: Box, b: Box) => {
  const [dx, dz] = [Math.max(b[0] - a[2], a[0] - b[2], 0), Math.max(b[1] - a[3], a[1] - b[3], 0)];
  return far(dx, dz);
};
/** The rectangle along (ux, uz) from (rx, rz), from a0 to a1 m and `half` m each side. */
const along = ([rx, rz, ux, uz]: Box, a0: number, a1: number, half: number): Box => [
  rx + Math.min(a0 * ux, a1 * ux) - half * Math.abs(uz),
  rz + Math.min(a0 * uz, a1 * uz) - half * Math.abs(ux),
  rx + Math.max(a0 * ux, a1 * ux) + half * Math.abs(uz),
  rz + Math.max(a0 * uz, a1 * uz) + half * Math.abs(ux),
];

/**
 * The ramps over the cracks of field `f`, x, z from the centre line and the way (RiftSpec.kickers),
 * and the rectangles x0, z0, x1, z1 to level along their run-ups and landings (ground.ts).
 */
export const kickersOf = (
  seed: number,
  r: Rille,
  f: Field,
  rift: Rift,
): { kickers: number[][]; level: Box[] } => {
  const d = draws(seed + RAMP_SEED);
  const open = (x: number, z: number) => rift.gap(Math.floor(x / S), Math.floor(z / S));
  /** What a ramp, its run-up and its landing keep off, x, z from the line, and by how much. */
  const solid: [Box, number][] = [
    ...f.mounds.map((m): [Box, number] => [[m.x, m.z - 140, m.x, m.z - 140], m.r]),
    ...f.bowls.map((b): [Box, number] => [[b.x, b.z - 140, b.x, b.z - 140], reachOf(b)]),
    ...f.sinks.map(([x, z, s]): [Box, number] => [[x, z, x, z], 1.15 * s + 0.5]),
    ...f.outcrops.flatMap(o =>
      o.mesas.map(([x0, z0, x1, z1]): [Box, number] => [[x0, z0 - 140, x1, z1 - 140], 1]),
    ),
    ...f.rocks.map((k): [Box, number] => [[k.x, k.z - 140, k.x, k.z - 140], 1.3 * k.r + 0.5]),
    ...BASE_KEEP.map(([x0, z0, x1, z1]): [Box, number] => [[x0, z0 - 140, x1, z1 - 140], 1]),
    // The spires' lips.
    ...r.spires.map((x): [Box, number] => [[x - 4, 0, x + 4, 16], 0]),
  ];
  // The ground that is level or measured: no raised node by it.
  const level = [...f.flats, ...f.strips];
  /** Whether a raised rectangle keeps off the lanes, looked at every metre. */
  const offLanes = (box: Box) =>
    f.lanes.every(l =>
      l.slice(1).every(([x1, z1], i) => {
        const [x0, z0]: P2 = l[i];
        const n = Math.ceil(far(x1 - x0, z1 - z0));
        return Array.from({ length: n + 1 }, (_, k) => k / n).every(t => {
          const [x, z] = [x0 + t * (x1 - x0), z0 + t * (z1 - z0) - 140];
          return between(box, [x, z, x, z]) >= RAMP_LANE;
        });
      }),
    );
  /**
   * How far past its point a ramp's crack ends, the widest across it; none where it is not flown:
   * its edge at the ramp's top, a void a jump clears, unbroken ground before and after.
   */
  const flown = ([rx, rz, ux, uz]: Box): number | undefined => {
    let past = 0;
    for (const b of LINES) {
      const gap = (a: number) => open(rx + a * ux - b * uz, rz + a * uz + b * ux);
      let edge = RAMP_EDGE[0];
      while (edge <= RAMP_EDGE[1] && !gap(edge)) {
        edge += S / 2;
      }
      let over = edge;
      while (over - edge <= RAMP_VOID[1] && gap(over)) {
        over += S / 2;
      }
      if (
        edge > RAMP_EDGE[1] ||
        over < 0 ||
        over - edge < RAMP_VOID[0] ||
        over - edge > RAMP_VOID[1]
      ) {
        return undefined;
      }
      for (let a = S; a <= RAMP_RUN; a += S) {
        if (gap(edge - a) || (a <= RAMP_LAND && gap(over + a))) {
          return undefined;
        }
      }
      // Another crack where a jump comes down.
      for (let a = RAMP_JUMP[0]; a <= RAMP_JUMP[1]; a += S) {
        if (gap(edge + a) && edge + a > over) {
          return undefined;
        }
      }
      past = Math.max(past, over);
    }
    return past;
  };
  /** A ramp at k that finds room, with the ground kept level along its run-up and its landing. */
  const fit = (k: number[]): Placed | undefined => {
    const past = flown(k);
    if (past === undefined) {
      return undefined;
    }
    const [rect] = rampsOf([k]).kickerRects;
    // Its raised nodes, and what is levelled for it.
    const top = along(k, -6, -2, 2);
    const way = along(k, -RAMP_RUN, past + RAMP_LAND, 2);
    return solid.every(([b, by]) => between(rect, b) >= by && between(way, b) >= by) &&
      // A boulder stands as it did, on the ground it had.
      f.rocks.every(o => !under(o, top)) &&
      level.every(b => between(top, b) >= LEVEL) &&
      offLanes(rect)
      ? { k, way }
      : undefined;
  };
  const fits: Placed[] = [];
  for (const [ux, uz] of WAYS) {
    for (let x = 2 * CELL; x <= 160 - 2 * CELL; x += CELL) {
      for (let z = 4 * CELL; z <= 64; z += CELL) {
        // Its top's nodes 2 m short of the ramp's point, two of them 2 m each side of its middle,
        // or a metre aside.
        for (const o of [0, -1, 1]) {
          const got = fit([x + (ux ? 2 * ux : 2 + o), z + (uz ? 2 * uz : 2 + o), ux, uz]);
          if (got) {
            fits.push(got);
          }
        }
      }
    }
  }
  /** Whether two ramps stand together: apart, or facing each other over one crack. */
  const pair = ([ax, az, ux, uz]: Box, [bx, bz, vx, vz]: Box) =>
    far(ax - bx, az - bz) >= RAMP_APART ||
    (ux === -vx &&
      uz === -vz &&
      Math.abs((bx - ax) * uz - (bz - az) * ux) < 1 &&
      (bx - ax) * ux + (bz - az) * uz >= 0);
  const n = d.int(RAMPS);
  let out: Placed[] = [];
  for (let t = 0; out.length < n && t < RAMP_DRAWS; t++) {
    const got: Placed[] = [];
    for (const g of d.shuffle(fits)) {
      if (got.length < n && got.every(o => pair(o.k, g.k))) {
        got.push(g);
      }
    }
    out = got.length > out.length ? got : out;
  }
  return { kickers: out.map(o => o.k), level: out.map(o => o.way) };
};
