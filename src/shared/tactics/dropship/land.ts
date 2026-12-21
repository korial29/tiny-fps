// Where a drop's ship sets down and where its squad comes out (the user, 2026-12-20: the squad
// appears at the ramp's foot and runs out, never under the hull). The ship stands BEHIND metres
// from the squad's landing spot, its ramp toward the spot, on the first heading round from the
// enemy's way (its nose toward them); else anywhere within FAR of the spot, the nearest first.
// It needs its skids and the ramp's lip on a level floor, its nose and pods over neither a box
// nor a roof's edge, and the squad's line at the ramp's foot on walkable floor near its own, clear
// of its footprint. On a map with a sea, all of it on dry ground (DRY_BY over the water). tactics.ts
// land() puts the squad there; draw.ts the ship.
import { ashore, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { floorAt } from '../../physics/collision';
import type { World } from '../../world';
import { MAX_SIZE } from '../data';
import { formationSlots } from '../formation';
import {
  BEHIND,
  DRY_BY,
  FOOT_OUT,
  HULL,
  LEVEL_TO,
  POD_R,
  PODS,
  RAMP_L,
  RAMP_Y,
  RAMP_Z,
  SKID_X,
  SKID_Z0,
  SKID_Z1,
} from './data';
import { flightsFirst } from './seraph';

/** Model-space points (x, z) that must stand on the floor: the skids' ends and middles. */
const FEET: [number, number][] = [
  [-SKID_X, SKID_Z0],
  [SKID_X, SKID_Z0],
  [-SKID_X, SKID_Z1],
  [SKID_X, SKID_Z1],
  [-SKID_X, 0],
  [SKID_X, 0],
];
/** The ramp's lip, down on the floor, and the ramp's foot the squad comes out at, past it. */
const LIP_Z = RAMP_Z + Math.sqrt(RAMP_L ** 2 - RAMP_Y ** 2);
const LIP: [number, number] = [0, LIP_Z - 0.1];
const FOOT_Z = LIP_Z + FOOT_OUT;
/** Points under the nose and the pods that nothing may stand up into (a parapet, a box). */
const CLEAR: [number, number][] = [
  [0, HULL[HULL.length - 1][0]],
  ...PODS.flatMap(([x, z]): [number, number][] => [
    [-x, z],
    [x, z],
    [-x - POD_R * 0.8, z],
    [x + POD_R * 0.8, z],
  ]),
];
/**
 * The ship's footprint in model space, ramp down, with a margin: x within ±halfW, z from the nose
 * (z0) to the ramp's lip (z1). A fighter's place must lie outside it.
 */
export const FOOTPRINT = {
  halfW: PODS[0][0] + POD_R + 0.3,
  z0: HULL[HULL.length - 1][0] - 0.3,
  z1: LIP_Z + 0.3,
};
/** The headings tried, from the enemy's way out to either side by turns; the reaches, closer in. */
const TURNS = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8].map(k => (k * Math.PI) / 8);
/** The grid of other middles tried round the spot: its step and its reach, metres. */
const [GRID, FAR] = [1, 21];
/** The step the ramp's lip may come down (off a deck onto the roof), and how far below the ship the floor under its nose and pods may lie (no overhang past an edge). */
const [LIP_TO, OVER] = [1.0, 1.5];
/** How far a fighter's place may sit off the ship's floor (the ramp's lip may come down a step). */
const PLACE_TO = 1;
/**
 * Metres a place may lie off the nav's floor (ashore()): a drop on either flank (the user's
 * identical flanks, 2026-12-21) set blue's squad down on Tranquility's A with a place 1.5 m off it.
 */
const NAV_TO = 0.5;

export interface Landing {
  /** The ship's middle on the floor, and its yaw (0 faces -z). */
  at: Vec3;
  yaw: number;
  /** MAX_SIZE places at the ramp's foot, abreast, walking out. */
  places: Vec3[];
}

/** The ship's frame at `c` with yaw `yaw`: world (x, z) from model (x, z) (nose -z), and back. */
const frameOf = (c: Vec3, yaw: number) => {
  const [fx, fz, rx, rz] = [-Math.sin(yaw), -Math.cos(yaw), Math.cos(yaw), -Math.sin(yaw)];
  return {
    world: ([x, z]: [number, number]): [number, number] => [
      c[0] + rx * x - fx * z,
      c[2] + rz * x - fz * z,
    ],
    model: (p: Vec3): [number, number] => {
      const [dx, dz] = [p[0] - c[0], p[2] - c[2]];
      return [dx * rx + dz * rz, -(dx * fx + dz * fz)];
    },
  };
};

/** Whether `p` stands clear of the footprint of a ship at `at` with yaw `yaw`. */
export const clearOf = (at: Vec3, yaw: number, p: Vec3) => {
  const [x, z] = frameOf(at, yaw).model(p);
  return Math.abs(x) > FOOTPRINT.halfW || z < FOOTPRINT.z0 || z > FOOTPRINT.z1;
};

/** The ship at `c` (x, z) with heading `yaw`: on its floor, with a weight of what fails in it. */
const tryLanding = (w: World, spot: Vec3, c: [number, number], yaw: number) => {
  const c0: Vec3 = [c[0], spot[1], c[1]];
  const { world } = frameOf(c0, yaw);
  const top = spot[1] + 1.5;
  const floor = (p: [number, number]) => floorAt(w, ...world(p), top);
  const feet = FEET.map(floor);
  const y = Math.max(...feet);
  const at: Vec3 = [c0[0], Number.isFinite(y) ? y : spot[1], c0[2]];
  let bad = 0;
  if (!Number.isFinite(y) || feet.some(f => y - f >= LEVEL_TO)) {
    bad += 10;
  }
  if (!(Math.abs(floor(LIP) - at[1]) < LIP_TO)) {
    bad += 5;
  }
  // Nothing up into the nose and pods, and no overhang past a roof's edge.
  bad += CLEAR.filter(p => !(floor(p) <= at[1] + LEVEL_TO && floor(p) >= at[1] - OVER)).length * 5;
  // On a sea's map, none of it over the water or its edge (Landfall, lot 5).
  const sea = w.def.water;
  if (sea !== undefined) {
    bad += [...feet, floor(LIP), ...CLEAR.map(floor)].filter(f => !(f >= sea + DRY_BY)).length * 10;
  }
  return { at, yaw, bad, world };
};

/** Whether place `p` lies more than NAV_TO off the nav's walkable floor. */
const offNav = (w: World, p: Vec3) => {
  const on = ashore(navOf(w), w, p);
  return !on || Math.hypot(on[0] - p[0], on[2] - p[2]) > NAV_TO;
};

/** The squad's places at the ramp's foot of a ship tried, abreast and facing it, and what fails. */
const placesOf = (w: World, t: ReturnType<typeof tryLanding>) => {
  const [x, z] = t.world([0, FOOT_Z]);
  const places = formationSlots(w, [x, t.at[1], z], t.yaw, 'line', MAX_SIZE);
  // Each on floor of his own: floorNear() pulls a place with no floor back toward the foot, so
  // two that end within a metre of each other found none.
  const bad = places.filter(
    (p, k) =>
      !clearOf(t.at, t.yaw, p) ||
      Math.abs(p[1] - t.at[1]) > PLACE_TO ||
      offNav(w, p) ||
      (w.def.water !== undefined && !(p[1] >= w.def.water + DRY_BY)) ||
      places.some((q, j) => j !== k && Math.hypot(p[0] - q[0], p[2] - q[2]) < 1),
  ).length;
  return { places, bad: bad * 3 };
};

/**
 * The ships' middles tried: first BEHIND metres from the spot on each heading (its ramp toward
 * the spot), then every GRID metres round the spot out to FAR, the nearest first, on each heading.
 */
const centres = (spot: Vec3, toward: number): [number, number, number][] => {
  const out: [number, number, number][] = TURNS.map(turn => {
    const yaw = toward + turn;
    return [spot[0] - Math.sin(yaw) * BEHIND, spot[2] - Math.cos(yaw) * BEHIND, yaw];
  });
  const grid: [number, number][] = [];
  for (let i = -FAR; i <= FAR; i += GRID) {
    for (let j = -FAR; j <= FAR; j += GRID) {
      if (Math.hypot(i, j) <= FAR) {
        grid.push([i, j]);
      }
    }
  }
  grid.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [i, j] of grid) {
    for (const turn of TURNS) {
      out.push([spot[0] + i, spot[2] + j, toward + turn]);
    }
  }
  return out;
};

const cache = new WeakMap<World, Map<string, Landing>>();

/** Where a drop of `team` at `spot` sets its ship down and lets its squad out (built once a spot). */
export const dropLanding = (w: World, spot: Vec3, team: number): Landing => {
  let known = cache.get(w);
  if (!known) {
    cache.set(w, (known = new Map()));
  }
  const key = `${spot} ${team}`;
  const had = known.get(key);
  if (had) {
    return had;
  }
  const [mine, theirs] = [w.def.teams[team].base, w.def.teams[1 - team].base];
  const toward = Math.atan2(-(theirs[0] - mine[0]), -(theirs[2] - mine[2]));
  let best: Landing | undefined;
  let least = Infinity;
  // On Seraphfall, a flight through the hanging map is taken last (seraph.ts): the tries whose
  // flight is clear first, the others with its toll.
  const tries = flightsFirst(w, spot, centres(spot, toward));
  for (const [x, z, yaw, toll] of tries) {
    if (toll >= least) {
      continue;
    }
    const t = tryLanding(w, spot, [x, z], yaw);
    t.bad += toll;
    // The squad's places only for a ship that stands: they cost the nav's look-ups.
    if (t.bad >= least) {
      continue;
    }
    const p = placesOf(w, t);
    if (t.bad + p.bad < least) {
      least = t.bad + p.bad;
      best = { at: t.at, yaw: t.yaw, places: p.places };
    }
    if (!least) {
      break;
    }
  }
  known.set(key, best!);
  return best!;
};

/** The ship's middle on the ground and its yaw for a drop of `team` at `spot` (dropLanding()). */
export const shipLanding = (w: World, spot: Vec3, team: number): { at: Vec3; yaw: number } => {
  const { at, yaw } = dropLanding(w, spot, team);
  return { at, yaw };
};
