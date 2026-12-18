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
  CRACK_CLEAR,
  CRACK_FLOOR,
  RADII_FLOOR,
  CRACK_WIDE,
  FORK,
  FORK_LONG,
  FORK_TURN,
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
  MESA_LANE,
  MOUNDS,
  MOUND_H,
  OUTCROPS,
  OUTCROP_FLOOR,
  MOUND_R,
  ROCKS,
  ROCK_H,
  ROCK_HOME,
  ROCK_NEAR,
  ROCK_R,
  SINK,
  SINK_R,
  TRUNK,
  TURN,
  TURN_WIDE,
} from './data';
import { outcrop } from './shelves';
import type { Bowl, Field, Outcrop, P2, Rille } from './types';

/** Places tried for a feature before it is left out. */
const TRIES = 40;
/** How far from level ground a feature's reach keeps: a node of the 4 m lattice within this of a level point is level. */
const LEVEL = 6;
/** The lip's notches reach 14.5 m from the centre line: what changes the ground keeps past them. */
const LIPS = 140 + 8 + 6.5;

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

/** The metres of a field's cracks, red's. */
export const crackLength = (cracks: readonly (readonly (readonly number[])[])[]) =>
  cracks.reduce(
    (t, c) => t + c.slice(1).reduce((u, p, i) => u + far(p[0] - c[i][0], p[1] - c[i][1]), 0),
    0,
  );

/**
 * The field round the rille drawn. With `early` off, its rock shelves come after its craters and
 * cracks are topped up, not before the lanes: a crowded field keeps room for its relief.
 */
export const field = (d: Draw, r: Rille, lips = LIPS, early = true): Field => {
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
  /** The lanes, once drawn: a crater or a crack drawn after them keeps off them. */
  let drawnLanes: P2[][] = [];
  /** A crater drawn; none where it finds no room. */
  const drawBowl = (): Bowl | undefined => {
    const b: Bowl = {
      x: 0,
      z: 0,
      r: d.step(CRATER_R),
      deep: d.step(CRATER_DEEP, 0.1),
      rim: d.step(CRATER_RIM, 0.1),
    };
    const h = hollowOf(b);
    [b.x, b.z] = spot(lips + 1.5 + h);
    // The lowered square stays inside the rift's grid (76 m from the line) and off the lips; the
    // trunk out of the door stays straight.
    return b.z - h > lips + 1 &&
      b.z + h < 215 &&
      toSegment(b.x, b.z, DOOR as P2, TRUNK as P2) >= reachOf(b) + LANE_CLEAR &&
      off(b.x, b.z, reachOf(b), fixed, BOWL_LEVEL) &&
      // A rack stands on the ground's 4 m lattice: a node of its square on the rim tilted it.
      fixed.slice(-4).every(([px, pz]) => far(b.x - px, b.z - pz) >= reachOf(b) + LEVEL) &&
      apart(b.x, b.z, reachOf(b)) &&
      drawnLanes.every(l =>
        l.slice(1).every((p, i) => toSegment(b.x, b.z, l[i], p) >= reachOf(b) + LANE_CLEAR),
      )
      ? b
      : undefined;
  };
  const drawn: Bowl[] = [];
  for (let n = d.int(CRATERS), k = 0; drawn.length < n && k < TRIES * n; k++) {
    const b = drawBowl();
    if (b) {
      drawn.push(b);
      taken.push([b.x, b.z, reachOf(b)]);
    }
  }

  // The cracks, a network a seed of its own (the hand-made map's run to the dome's door): from the
  // lip, winding away from the rille, a branch forking off some; drawn before the lanes, which
  // then bend round them as round the craters.
  /** Whether a crack's point (x, zc) of reach `reach` keeps off the strips, the spires, the base and the others. */
  const room = (x: number, zc: number, reach: number) =>
    140 + zc + reach < 215 &&
    x - reach >= 2 &&
    x + reach <= 158 &&
    keeps.every(q => toRect(x, 140 + zc, q) >= reach + LANE_CLEAR) &&
    fixed.every(([px, pz]) => far(x - px, 140 + zc - pz) >= reach + LANE_CLEAR) &&
    based.every(([x0, z0, x1, z1]) => toRect(x, zc, [x0, z0, x1, z1]) >= reach + LEVEL) &&
    toSegment(x, 140 + zc, DOOR as P2, TRUNK as P2) >= reach + LANE_CLEAR &&
    apart(x, 140 + zc, reach);
  /** A crack from (x, zc) on bearing a (0: away from the rille), `long` m at most, `wide` half width at its start: as far as it finds room. */
  const crack = (x: number, zc: number, a: number, long: number, wide: number, mid = 0) => {
    const line = [[x, zc, wide]];
    for (let s = CRACK_STEP; s <= long; s += CRACK_STEP) {
      a = Math.min(Math.max(a + (d.next() - 0.5) * 0.8, mid - 1.2), mid + 1.2);
      [x, zc] = [x + CRACK_STEP * Math.sin(a), zc + CRACK_STEP * Math.cos(a)];
      const w = wide * (1 - (0.65 * s) / long);
      // Its first stretch crosses the lip's level ground: only the strips and the others count there.
      // It stops short of what it meets.
      if (!room(x, zc, 1.2 * w + 0.5)) {
        break;
      }
      line.push([x, zc, w]);
    }
    // Stopped short, it narrows to its end all the same.
    return line.map(([x, z], k) => [x, z, wide * (1 - (0.65 * k) / Math.max(line.length - 1, 1))]);
  };
  /** A crack's points every 2 m along it, (x, z) and reach: a lane keeps clear of its whole line. */
  const along = (l: number[][]) =>
    l.slice(1).flatMap(([x1, z1, w1], i) => {
      const [x0, z0, w0] = l[i];
      const n = Math.ceil(far(x1 - x0, z1 - z0) / 2);
      return Array.from({ length: n + 1 }, (_, k) => {
        const t = k / n;
        return [x0 + t * (x1 - x0), 140 + z0 + t * (z1 - z0), 1.2 * (w0 + t * (w1 - w0)) + 0.5];
      });
    });
  /** Whether a lane's legs keep their clearance off the craters and the cracks. */
  const clears = (l: P2[], x: number, z: number, reach: number, gap = LANE_CLEAR) =>
    l.slice(1).every((p, i) => toSegment(x, z, l[i], p) >= reach + gap);
  // A crack comes nearer a lane than a crater does: a runner who strays falls in.
  /** A crack cut back to where it still keeps CRACK_CLEAR off the lanes drawn. */
  const fit = (l: number[][]) => {
    let n = l.length;
    while (
      n > 1 &&
      !along(l.slice(0, n)).every(([x, z, reach]) =>
        drawnLanes.every(lane => clears(lane, x, z, reach, CRACK_CLEAR)),
      )
    ) {
      n--;
    }
    // Cut back, it narrows to its new end.
    return l
      .slice(0, n)
      .map(([x, z], k) => [x, z, l[0][2] * (1 - (0.65 * k) / Math.max(n - 1, 1))]);
  };
  /** A crack drawn on try k, with its fork when it has one; none when it finds no room. */
  const drawCrack = (k: number): number[][][] => {
    const [long, wide] = [d.step(CRACK_LONG), d.step(CRACK_WIDE, 0.1)];
    // Every other try from the lip, where the crossings leave it room; the others open in the
    // field and close there.
    const lip = k % 2 === 0;
    const [x0, z0] = lip
      ? [d.step([FIELD.x[0] + 4, FIELD.x[1] - 4]), 6]
      : [d.step([FIELD.x[0] + 4, FIELD.x[1] - 4]), d.step([22, 56])];
    // In the field, along the lanes' fan from the trunk (it fits between them) or across it.
    const mid = lip
      ? 0
      : Math.atan2(x0 - TRUNK[0], z0 + 140 - TRUNK[1]) + d.pick([0, Math.PI / 2, -Math.PI / 2]);
    if (!room(x0, lip ? 12 : z0, 1.2 * wide + 0.5)) {
      return [];
    }
    const line = fit(crack(x0, z0, mid + (d.next() - 0.5) * 1.2, long, wide, mid));
    // From the lip, the first point is in the rille and the line ends in the field: a dead end.
    if (lip ? line.at(-1)![1] > 20 : line.length > 3) {
      const fork = d.chance(FORK)
        ? (() => {
            for (let t = 0; t < 8; t++) {
              const [fx, fz, fw] = line[d.int([2, line.length - 2])];
              const side = d.chance(0.5) ? 1 : -1;
              const turn = mid + side * d.step(FORK_TURN);
              const f = fit(crack(fx, fz, turn, d.step(FORK_LONG), 0.8 * fw, turn));
              if (f.length > 2) {
                return f;
              }
            }
            return undefined;
          })()
        : undefined;
      return fork ? [line, fork] : [line];
    }
    return [];
  };
  /** Takes a crack's room for what comes after. */
  const take = (l: number[][]) => taken.push(...l.map(([x, z, w]) => [x, 140 + z, 1.2 * w + 0.5]));
  const drawnCracks: number[][][] = [];
  for (let n = d.int(CRACKS), k = 0; drawnCracks.length < n && k < TRIES * n; k++) {
    for (const l of drawCrack(k)) {
      drawnCracks.push(l);
      take(l);
    }
  }
  // The rock shelves next (the user, 2026-12-18), the lanes bent round them as round the craters
  // and the cracks: drawn after the lanes, they found no room (one seed in three had none). Each mesa keeps off the trunk out of the door and off the dome's door as the boulders do;
  // its run-up may cross a lane (a bot turns off its run there to climb) but keeps off the rest.
  type Placed = { o: Outcrop; reach: number[][] };
  const solid = (l: P2[], { o, reach }: Placed) =>
    reach.slice(0, o.mesas.length).every(([x, z, r]) => clears(l, x, z, r, LANE_CLEAR + MESA_LANE));
  const drawOutcrop = (lane: (x: number, z: number, reach: number) => boolean, short = false) =>
    outcrop(
      d,
      lips + 2,
      (x, z, reach) =>
        z - reach > lips + 1 &&
        far(x - DOOR[0], z - DOOR[1]) >= reach + ROCK_HOME &&
        toSegment(x, z, DOOR as P2, TRUNK as P2) >= reach + LANE_CLEAR + MESA_LANE &&
        lane(x, z, reach) &&
        off(x, z, reach + MESA_LANE, fixed, 2) &&
        apart(x, z, reach),
      (x, z, reach) => z - reach > lips + 1 && off(x, z, reach, [], 0) && apart(x, z, reach),
      short,
    );
  let placed: Placed[] = [];
  for (let n = early ? d.int(OUTCROPS) : 0, k = 0; placed.length < n && k < TRIES * n; k++) {
    const got = drawOutcrop(() => true);
    if (got) {
      placed.push(got);
      taken.push(...got.reach);
    }
  }

  const round = (l: P2[], bowls: Bowl[], cracks: number[][][], shelves: Placed[] = placed) =>
    shelves.every(p => solid(l, p)) &&
    bowls.every(b => clears(l, b.x, b.z, reachOf(b))) &&
    cracks.every(c => along(c).every(([x, z, reach]) => clears(l, x, z, reach, CRACK_CLEAR)));
  // The lanes: out of the door, down the trunk, to a turn, to the crossing's start; the turn
  // drawn again until the lane clears the craters and the cracks, one it cannot clear left out.
  let bowls = drawn;
  let cracks = drawnCracks;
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
      if (round(lane, bowls, cracks)) {
        return lane;
      }
    }
    bowls = bowls.filter(b => round(lane, [b], [], []));
    cracks = cracks.filter(c => round(lane, [], [c], []));
    placed = placed.filter(p => solid(lane, p));
    return lane;
  });
  taken.splice(
    0,
    taken.length,
    ...bowls.map(b => [b.x, b.z, reachOf(b)]),
    ...cracks.flatMap(c => c.map(([x, z, w]) => [x, 140 + z, 1.2 * w + 0.5])),
    ...placed.flatMap(p => p.reach),
  );
  /** The points kept level: the lanes' corners, the crossings' landings, the field's racks. */
  const points: P2[] = [...lanes.flatMap(l => l), ...fixed];
  const flats = [...based, ...points.map(([x, z]) => [x, z - 140, x, z - 140])];
  /** Whether a feature of reach `reach` at (x, z) keeps off the lanes, the base and the level ground (by `level` past its reach: a boulder leaves the ground as it is). */
  const clear = (x: number, z: number, reach: number, level = LEVEL) =>
    lanes.every(l => l.slice(1).every((p, i) => toSegment(x, z, l[i], p) >= reach + LANE_CLEAR)) &&
    off(x, z, reach, points, level);
  // Topped up to RADII_FLOOR and CRACK_FLOOR m: craters and cracks drawn round the lanes now that
  // they are known.
  drawnLanes = lanes;
  for (let k = 0; bowls.reduce((t, b) => t + b.r, 0) < RADII_FLOOR && k < 4 * TRIES; k++) {
    const b = drawBowl();
    if (b) {
      bowls.push(b);
      taken.push([b.x, b.z, reachOf(b)]);
    }
  }
  for (let k = 0; crackLength(cracks) < CRACK_FLOOR && k < 4 * TRIES; k++) {
    for (const l of drawCrack(k)) {
      cracks.push(l);
      take(l);
    }
  }
  // Topped up to OUTCROP_FLOOR shelves round the lanes now that they are known, then each laid on
  // level ground, its run-up too.
  for (let k = 0; placed.length < OUTCROP_FLOOR && k < 4 * TRIES; k++) {
    // The second half of the tries two tiers only: shorter, it finds room where three did not.
    const got = drawOutcrop(
      (x, z, reach) => lanes.every(l => clears(l, x, z, reach, LANE_CLEAR + MESA_LANE)),
      k >= 2 * TRIES,
    );
    if (got) {
      placed.push(got);
      taken.push(...got.reach);
    }
  }
  const outcrops = placed.map(p => p.o);
  // Level under the whole outcrop, its run-up too: a swell between two tiers stood over the lower
  // top, and a leap across came down on it.
  for (const { from, mesas } of outcrops) {
    const xs = [from[0], ...mesas.flatMap(m => [m[0], m[2]])];
    const zs = [from[1], ...mesas.flatMap(m => [m[1], m[3]])];
    flats.push([Math.min(...xs), Math.min(...zs) - 140, Math.max(...xs), Math.max(...zs) - 140]);
  }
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
  const mounds: Field['mounds'] = [];
  for (let n = d.int(MOUNDS), k = 0; mounds.length < n && k < TRIES * n; k++) {
    const [r0, h] = [d.step(MOUND_R), d.step(MOUND_H, 0.1)];
    const [x, z] = spot(lips + r0);
    if (z - r0 > lips && clear(x, z, r0) && apart(x, z, r0)) {
      mounds.push({ x, z, r: r0, h });
      taken.push([x, z, r0]);
    }
  }
  const sinks: number[][] = [];
  if (d.chance(SINK)) {
    for (let k = 0; !sinks.length && k < TRIES; k++) {
      const r0 = d.step(SINK_R);
      const reach = 1.15 * r0 + 0.5;
      const [x, z] = spot(lips + reach + 4);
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
    const [x, z] = spot(lips + reach);
    const near = lanes.some(l =>
      l.slice(1).some((p, i) => toSegment(x, z, l[i], p) < reach + LANE_CLEAR + ROCK_NEAR),
    );
    // Not by the dome's door, where the spawns come out and the flag is.
    const home = far(x - DOOR[0], z - DOOR[1]) >= reach + ROCK_HOME;
    if (near && home && clear(x, z, reach, 2) && apart(x, z, reach)) {
      rocks.push({ x, z, r: r0, h, s: 1000 + Math.floor(d.next() * 9000) });
      taken.push([x, z, reach]);
    }
  }
  return {
    lanes,
    bowls,
    mounds,
    rocks,
    outcrops,
    cracks,
    sinks,
    flats,
    strips,
    packs,
    swell: [d.int([0, 999]), d.int([0, 999])],
  };
};
