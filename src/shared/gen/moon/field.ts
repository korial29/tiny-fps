// The field of a generated Tranquility, red's half, between the rille's lips and the base: the
// bots' lanes from the dome's door to each crossing, then what stands round them, each kept clear
// of the lanes, the level ground and the others: craters, mounds, boulders as cover by the lanes,
// cracks from the lip that end in the field (it stays one piece) and a sinkhole. Drawn at random
// places, so a seed's field is laid out its own way. No DOM, no Node API.
import { RACKS } from '../../moon/layout';
import { FLATS } from '../../moon/sites';
import type { Draw } from '../random';
import {
  BASE_KEEP,
  BASE_PICKUPS,
  BEND,
  BEND_WIDE,
  SWERVE,
  CRACKS,
  CRACK_LONG,
  CRACK_STEP,
  CRACK_WIDE,
  CRATERS,
  CRATER_DEEP,
  CRATER_OUT,
  BOWL_LEVEL,
  CRATER_R,
  CRATER_RIM,
  DOOR,
  FIELD,
  FIELD_PACKS,
  GAP,
  PACK_GAP,
  LANE_CLEAR,
  MOUNDS,
  MOUND_H,
  MOUND_R,
  ROCKS,
  ROCK_H,
  ROCK_NEAR,
  ROCK_R,
  SINK,
  SINK_R,
  TRUNK,
  TURN,
  TURN_WIDE,
} from './data';
import type { Bowl, Field, P2, Rille } from './types';

/** Places tried for a feature before it is left out. */
const TRIES = 40;
/** How far from level ground a feature's reach keeps: a node of the 4 m lattice within this of a level point is level. */
const LEVEL = 6;
/** The lip's notches reach 14.5 m from the centre line: what changes the ground keeps past them. */
const LIPS = 140 + 14.5;

const far = (a: number, b: number) => Math.sqrt(a * a + b * b);
/** The distance from (x, z) to the segment from a to b. */
const toSegment = (x: number, z: number, [ax, az]: P2, [bx, bz]: P2) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1);
  return far(x - ax - t * dx, z - az - t * dz);
};
/** The distance from (x, z) to the rectangle x0, z0, x1, z1. */
const toRect = (x: number, z: number, [x0, z0, x1, z1]: number[]) =>
  far(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1, 0));

/** A crater's reach: where its rim has fallen to the field, the noise of its radius (10 %) taken in. */
export const reachOf = (b: Bowl) => b.r * CRATER_OUT * 1.1;
/** The half side of the square round a crater whose slab is lowered: its bowl and the lattice's triangles that reach into it. */
export const hollowOf = (b: Bowl) => Math.ceil(1.1 * b.r + 5.7);

/** The field round the rille drawn. */
export const field = (d: Draw, r: Rille): Field => {
  // The crossings' strips, level, from the line to past their lane's start (and the jump's landing).
  const strips = r.crossings.map(c => [
    c.span[0],
    0,
    c.span[1],
    Math.max(c.start[1] - 140, 16) + 2,
  ]);
  /** The points kept level besides the lanes' corners: the crossings' landings, the field's racks. */
  const fixed: P2[] = [
    ...r.crossings.map(c => [c.x + (c.kind === 'stones' ? 2.5 : 0), 155] as P2),
    ...(['rifle', 'rail', 'flak', 'rocket'] as const).map(k => [RACKS[k][0], RACKS[k][2]] as P2),
  ];
  // The base, the crossings' strips and the lip by each spire.
  const keeps = [
    ...BASE_KEEP,
    ...strips.map(([x0, z0, x1, z1]) => [x0, 140 + z0, x1, 140 + z1]),
    ...r.spires.map(x => [x - 4, 140, x + 4, 156]),
  ];
  // The hand-made map's base, rovers and packs by the base keep their level ground.
  const based = FLATS.filter(([, z0]) => z0 >= 56);
  /** Whether (x, z) keeps `reach` + `level` off the fixed points, the keeps, the base's level ground and the arena's edges. */
  const off = (x: number, z: number, reach: number, points: P2[], level: number) =>
    points.every(([px, pz]) => far(x - px, z - pz) >= reach + level) &&
    keeps.every(k => toRect(x, z, k) >= reach + level) &&
    based.every(
      ([x0, z0, x1, z1]) => toRect(x, z, [x0, 140 + z0, x1, 140 + z1]) >= reach + level,
    ) &&
    x - reach >= LEVEL &&
    x + reach <= 160 - LEVEL;
  /** Reaches taken: x, z and reach of each feature placed. */
  const taken: number[][] = [];
  const apart = (x: number, z: number, reach: number) =>
    taken.every(([tx, tz, tr]) => far(x - tx, z - tz) >= reach + tr + GAP);
  /** A place in the field, z from `lo` at least. */
  const spot = (lo: number) => [
    d.step([FIELD.x[0], FIELD.x[1]]),
    d.step([Math.max(FIELD.z[0], lo), FIELD.z[1]]),
  ];

  // The craters first, the lanes then bent round them: in a field 50 m deep, lanes drawn first
  // left a crater no room (one seed in six had one).
  const drawn: Bowl[] = [];
  for (let n = d.int(CRATERS), k = 0; drawn.length < n && k < TRIES * n; k++) {
    const b: Bowl = {
      x: 0,
      z: 0,
      r: d.step(CRATER_R),
      deep: d.step(CRATER_DEEP, 0.1),
      rim: d.step(CRATER_RIM, 0.1),
    };
    const h = hollowOf(b);
    [b.x, b.z] = spot(LIPS + 1.5 + h);
    // The lowered square stays inside the rift's grid (76 m from the line) and off the lips; the
    // trunk out of the door stays straight.
    if (
      b.z - h > LIPS + 1 &&
      b.z + h < 215 &&
      toSegment(b.x, b.z, DOOR as P2, TRUNK as P2) >= reachOf(b) + LANE_CLEAR &&
      off(b.x, b.z, reachOf(b), fixed, BOWL_LEVEL) &&
      apart(b.x, b.z, reachOf(b))
    ) {
      drawn.push(b);
      taken.push([b.x, b.z, reachOf(b)]);
    }
  }
  /** Whether a lane's legs keep their clearance off the craters. */
  const round = (l: P2[], bowls: Bowl[]) =>
    bowls.every(b =>
      l.slice(1).every((p, i) => toSegment(b.x, b.z, l[i], p) >= reachOf(b) + LANE_CLEAR),
    );
  // The lanes: out of the door, down the trunk, to a turn, to the crossing's start; the turn
  // drawn again until the lane clears the craters, a crater it cannot clear left out.
  let bowls = drawn;
  const lanes = r.crossings.map(({ start }): P2[] => {
    let lane: P2[] = [];
    for (let k = 0; k < TRIES; k++) {
      lane = [
        [DOOR[0], DOOR[1]],
        [TRUNK[0], TRUNK[1]],
        // Half the tries in the usual bend, half in the wide one.
        [
          Math.round(
            2 *
              Math.min(
                Math.max(
                  80 +
                    (start[0] - 80) * d.step(k < TRIES / 2 ? BEND : BEND_WIDE, 0.05) +
                    (k < TRIES / 2 ? 0 : d.step([-SWERVE, SWERVE])),
                  FIELD.x[0],
                ),
                FIELD.x[1],
              ),
          ) / 2,
          d.step(k < TRIES / 2 ? TURN : TURN_WIDE),
        ],
        start,
      ];
      if (round(lane, bowls)) {
        return lane;
      }
    }
    bowls = bowls.filter(b => round(lane, [b]));
    return lane;
  });
  taken.splice(0, taken.length, ...bowls.map(b => [b.x, b.z, reachOf(b)]));
  const turns = lanes.map(l => l[2]);
  // The packs on turns apart from each other and from the base's.
  const packs: P2[] = [];
  const base = Object.values(BASE_PICKUPS).flatMap(l => l.map(([x, , z]): P2 => [x, z]));
  for (const t of turns) {
    if (
      packs.length < FIELD_PACKS * 2 &&
      [...packs, ...base].every(([x, z]) => far(t[0] - x, t[1] - z) >= PACK_GAP)
    ) {
      packs.push(t);
    }
  }
  /** The points kept level: the lanes' corners, the crossings' landings, the field's racks. */
  const points: P2[] = [...lanes.flatMap(l => l), ...fixed];
  const flats = [...based, ...points.map(([x, z]) => [x, z - 140, x, z - 140])];
  /** Whether a feature of reach `reach` at (x, z) keeps off the lanes, the base and the level ground (by `level` past its reach: a boulder leaves the ground as it is). */
  const clear = (x: number, z: number, reach: number, level = LEVEL) =>
    lanes.every(l => l.slice(1).every((p, i) => toSegment(x, z, l[i], p) >= reach + LANE_CLEAR)) &&
    off(x, z, reach, points, level);
  const mounds: Field['mounds'] = [];
  for (let n = d.int(MOUNDS), k = 0; mounds.length < n && k < TRIES * n; k++) {
    const [r0, h] = [d.step(MOUND_R), d.step(MOUND_H, 0.1)];
    const [x, z] = spot(LIPS + r0);
    if (z - r0 > LIPS && clear(x, z, r0) && apart(x, z, r0)) {
      mounds.push({ x, z, r: r0, h });
      taken.push([x, z, r0]);
    }
  }
  // The cracks: from the lip, winding away from the rille, each point clear; long enough or none.
  const cracks: number[][][] = [];
  const crackSpots: number[][] = [];
  for (let n = d.int(CRACKS), k = 0; cracks.length < n && k < TRIES * n; k++) {
    const x0 = d.step([FIELD.x[0] + 4, FIELD.x[1] - 4]);
    const [long, wide] = [d.step(CRACK_LONG), d.step(CRACK_WIDE, 0.1)];
    let [x, z, a] = [x0, 6, (d.next() - 0.5) * 0.9];
    const line = [[x, z, wide]];
    let ok = true;
    for (let s = 0; s < long && ok; s += CRACK_STEP) {
      a = Math.min(Math.max(a + (d.next() - 0.5) * 0.9, -0.9), 0.9);
      [x, z] = [x + CRACK_STEP * Math.sin(a), z + CRACK_STEP * Math.cos(a)];
      const w = wide * (1 - (0.6 * s) / long);
      const reach = 1.2 * w + 0.5;
      // Its first stretch crosses the lip's level ground: only the lanes, the strips and the others count there.
      ok =
        (z < 20
          ? lanes.every(l =>
              l.slice(1).every((p, i) => toSegment(x, 140 + z, l[i], p) >= reach + LANE_CLEAR),
            ) && keeps.every(q => toRect(x, 140 + z, q) >= reach + LEVEL)
          : clear(x, 140 + z, reach)) &&
        apart(x, 140 + z, reach) &&
        crackSpots.every(([cx, cz]) => far(x - cx, z - cz) >= 10);
      line.push([x, z, w]);
    }
    // The first point is in the rille, the line ends in the field: a dead end.
    if (ok && line.at(-1)![1] > 20) {
      cracks.push(line);
      crackSpots.push(...line);
    }
  }
  for (const [x, z, w] of cracks.flat()) {
    taken.push([x, 140 + z, 1.2 * w + 0.5]);
  }
  const sinks: number[][] = [];
  if (d.chance(SINK)) {
    for (let k = 0; !sinks.length && k < TRIES; k++) {
      const r0 = d.step(SINK_R);
      const reach = 1.15 * r0 + 0.5;
      const [x, z] = spot(LIPS + reach + 4);
      if (clear(x, z, reach) && apart(x, z, reach)) {
        sinks.push([x, z - 140, r0]);
        taken.push([x, z, reach]);
      }
    }
  }
  // The boulders: cover beside a lane, past its clearance and within ROCK_NEAR of it.
  const rocks: Field['rocks'] = [];
  for (let n = d.int(ROCKS), k = 0; rocks.length < n && k < TRIES * n; k++) {
    const [r0, h] = [d.step(ROCK_R, 0.1), d.step(ROCK_H, 0.1)];
    const reach = 1.3 * r0;
    const [x, z] = spot(LIPS + reach);
    const near = lanes.some(l =>
      l.slice(1).some((p, i) => toSegment(x, z, l[i], p) < reach + LANE_CLEAR + ROCK_NEAR),
    );
    if (near && clear(x, z, reach, 2) && apart(x, z, reach)) {
      rocks.push({ x, z, r: r0, h, s: 1000 + Math.floor(d.next() * 9000) });
      taken.push([x, z, reach]);
    }
  }
  return {
    lanes,
    bowls,
    mounds,
    rocks,
    cracks,
    sinks,
    flats,
    strips,
    packs,
    swell: [d.int([0, 999]), d.int([0, 999])],
  };
};
