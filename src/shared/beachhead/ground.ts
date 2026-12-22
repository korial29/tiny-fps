// The landing's ground (docs/ASSAULT.md "The blockout"): the seabed, the beach, the hill with its
// three gullies, the bunkers' spurs and floors, the trench under the crest and the shell holes in
// the sand. Only + - * /, Math.sqrt, Math.abs, Math.floor and the integer hash: the host, the
// predictor and the drawing build the same lattice (relief.ts). No DOM, no Node API.
import { noise } from '../maths/noise';
import { ground, raise, type ReliefDef } from '../relief';
import type { World } from '../world';
import { backX, LIP_Y } from './cliff';
import { BUNKERS, CASEMATE, CELL, FLOOR, FRAME, GULLIES, GULLY, HILL, MID, TRENCH } from './frame';

const c1 = (t: number) => Math.min(Math.max(t, 0), 1);
const sm = (t: number) => c1(t) * c1(t) * (3 - 2 * c1(t));
/** The lower of a and b, rounded over `k` where they meet (a polynomial smooth minimum). */
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/**
 * The shell holes already in the sand, x, z and radius: hollows a runner crouches or slides in,
 * a rim of thrown sand round each. By the water and past the bank, few in the open stretches
 * (cover.ts), none in a lane's middle.
 */
export const HOLES: [number, number, number][] = [
  [-9, 44, 2.6],
  [-8, 101, 2.4],
  [9, 21, 2.6],
  [10, 82, 2.8],
  [34, 53, 2.6],
  [35, 104, 2.4],
  [50, 24, 2.6],
  [51, 79, 2.6],
  [63, 41, 2.4],
];
/** A shell hole's depth at its middle and its rim's height. */
export const HOLE = { deep: 0.75, rim: 0.3 };

/**
 * The bank of shingle across the middle of the beach (the user, 2026-12-22: "the beach must be the main
 * challenge of the map"), a line worth holding: its crest waves `wave` m round x `x`, `high` m over the
 * sand, lower by `dips` of it here and there; steep over `sea` m on the sea's side, where a man
 * crouches out of the guns' sight, gentle over `land` m on theirs. Open over `half` m either side of
 * each of `gaps`, its ends `end` m long. Nobody is stopped by it: it is walked over, in full view.
 */
export const BANK = {
  x: 23,
  wave: 1.6,
  high: 2.3,
  dips: 0.25,
  sea: 3,
  land: 8,
  gaps: [22, 58, 97],
  half: 3.5,
  end: 3,
};
/** The bank's crest at z: its x, and how high it stands over the sand. */
export const bankAt = (z: number): [number, number] => {
  const { x, wave, high, dips, gaps, half, end } = BANK;
  let h = high * (1 - dips * noise(z / 6, 1.5, 67));
  for (const g of gaps) {
    h *= sm((Math.abs(z - g) - half) / end);
  }
  return [x + wave * (2 * noise(z / 13, 7.5, 65) - 1), h];
};
/** How high the bank stands over the sand at (x, z). */
const bank = (x: number, z: number): number => {
  if (Math.abs(x - BANK.x) > BANK.wave + BANK.land) {
    return 0;
  }
  const [cx, h] = bankAt(z);
  return h * (1 - sm((x < cx ? cx - x : x - cx) / (x < cx ? BANK.sea : BANK.land)));
};

/** Where the hill's foot is along z: FRAME.foot, waving HILL.wave either way. */
export const footOf = (z: number): number =>
  FRAME.foot + HILL.wave * (2 * noise(z / 19, 3.5, 61) - 1);
/** The crest's height at z: HILL.middle in the middle, HILL.ends at either end and past them. */
export const crestOf = (z: number): number => {
  const d = c1(Math.abs(z - MID) / MID);
  return HILL.ends + (HILL.middle - HILL.ends) * (1 - d * d);
};

/** The sand's and the bed's height across x, before the hill: the bed falls a metre in ten out to sea. */
const beach = (x: number): number =>
  x < FRAME.shore
    ? Math.max((x - FRAME.shore) / 10, -14)
    : FRAME.sand * c1((x - FRAME.shore) / (FRAME.wall - FRAME.shore)) +
      0.2 * c1((x - FRAME.wall) / 3);

/**
 * How far the headlands have risen at x: none by the beach, all behind the hill's foot (x 90 on;
 * the main session, 2026-12-19: their granite walls dwarfed the hill from the sea).
 */
export const headRise = (x: number): number => sm((x - 80) / 20);

/** The hill's foot over the sand at (x, z): the old hill's. */
const toe = (x: number, z: number): number => {
  const d = c1(Math.abs(z - MID) / MID);
  const old = HILL.old[0] + (HILL.old[1] - HILL.old[0]) * (1 - d * d);
  return HILL.toe * (old - FRAME.sand) * sm((x - footOf(z)) / HILL.foot);
};
/**
 * Metres behind the cliffs' lip from which a node of the lattice is up on the clifftop: the square
 * that jumps up is inside the rock's boxes (climb.ts), whose lip stands in front of it.
 */
export const BEHIND = 1;

/** The ground before the works are dug: the beach, the hill's foot, the clifftop and its rise, the headlands, the dunes. */
export const natural = (x: number, z: number): number => {
  let h = beach(x) + toe(x, z);
  // The lip is between x 95 and 105.
  const lip = x < 95 ? Infinity : x > 125 ? 104 : backX(z);
  if (x >= lip + BEHIND) {
    h =
      LIP_Y +
      (HILL.shelf - LIP_Y) * sm((x - lip - 3) / 4) +
      (crestOf(z) - HILL.shelf) * sm((x - HILL.flat) / (FRAME.crest - HILL.flat));
  }
  // Past the drawn rock at the beach's ends the land comes down in dunes, not in a cliff of sand.
  const out = sm((Math.max(-z, z - FRAME.wide) - 8) / 16);
  if (out > 0) {
    const low = beach(x) + toe(x, z);
    h += (low + (crestOf(z) - low) * sm((x - 76) / 62) - h) * out;
  }
  h -= HILL.fall * sm((x - FRAME.plateau) / HILL.back);
  // The headlands: the ground rising into rock past each end of the beach, low by the beach.
  const head = 4 + 5 * headRise(x);
  h += head * sm(-z / 16) + head * sm((z - FRAME.wide) / 16);
  // Low dunes on the upper beach, none on the wet sand.
  h += 0.6 * sm((x + 10) / 14) * (1 - sm((x - 64) / 5)) * (noise(x / 9, z / 9, 63) - 0.5);
  h += bank(x, z);
  return h;
};

/** Each bunker's floor. */
export const FLOORS = BUNKERS.map(() => FLOOR);

/** The trench's line at z: its x, zigzagging TRENCH.swing either way every TRENCH.leg m. */
export const trenchX = (z: number): number => {
  const t = z / TRENCH.leg;
  const m = t - 2 * Math.floor(t / 2);
  return TRENCH.x + TRENCH.swing * (1 - 2 * Math.abs(m - 1));
};
/** How open the trench is at z: 1 along its run, 0 at its ends and where it meets a gully. */
const trenchOpen = (z: number): number => {
  let k = sm((z - TRENCH.from) / 2) * sm((TRENCH.to - z) / 2);
  for (const g of GULLIES) {
    k *= sm((Math.abs(z - g) - GULLY.half - GULLY.wall - 1) / 2);
  }
  return k;
};
/** The trench's slant: a distance across x divided by this is the distance to its line. */
const SLANT = Math.sqrt(1 + ((2 * TRENCH.swing) / TRENCH.leg) * ((2 * TRENCH.swing) / TRENCH.leg));

const [[LIP_X, LIP_Z], [LIP_X1, LIP_Z1]] = CASEMATE.wings;
/** Metres over which a berm's flank rounds into its top, and into the ground at its foot (a concave toe). */
const [BERM_ROUND, BERM_TOE] = [1.6, 4];
const LIP_LONG = Math.sqrt((LIP_X1 - LIP_X) ** 2 + (LIP_Z1 - LIP_Z) ** 2);
/** Along a casemate's lip (from the front's corner out), and across it (its normal, toward the berm). */
const LIP_D = [(LIP_X1 - LIP_X) / LIP_LONG, (LIP_Z1 - LIP_Z) / LIP_LONG];
const LIP_N = [LIP_D[1], -LIP_D[0]];
/**
 * How far the berm's flank has risen `b` m behind the lip's line: 1.8 a metre by the lip (its
 * concrete holds it), past the lip's end (`past` 0 to 1) gentler and starting in a curve, so the
 * line it starts on, carried on past the lip, makes no crease in the dune.
 */
const rampOf = (b: number, past: number): number => {
  const [k, slope] = [0.01 + 5 * past, 1.8 - 0.9 * past];
  return slope * (b > k ? b - k / 2 : (b * b) / (2 * k));
};
/** The berm's earth over a casemate, at (lx, |z| a) from its middle on the floor f over the ground h,
 * or h where none is heaped: level `berm` over the floor on the roof and the walls, its flanks
 * falling 1.5 m a metre from the walls' outer faces down the spur's sides and from the lip up at
 * 60° (CASEMATE.lip over the ground at the lip), none before the front or the lip. */
const bermAt = (lx: number, a: number, f: number, h: number): number => {
  const { inside, wall, side, berm, lip } = CASEMATE;
  const behind = (lx - LIP_X) * LIP_N[0] + (a - LIP_Z) * LIP_N[1];
  if (behind <= 0) {
    return h;
  }
  const out = (lx - LIP_X) * LIP_D[0] + (a - LIP_Z) * LIP_D[1];
  const dx = Math.max(lx - inside[1] - side, inside[0] - wall - lx, 0);
  const dz = Math.max(a - inside[2] - side, 0);
  const rect = Math.sqrt(dx * dx + dz * dz);
  // Its flanks' foot and shoulders rounded into the dune (the user, 2026-12-22: "too angular").
  const top = smin(
    f + berm - 1.5 * rect,
    h + lip * (1 - sm((out - LIP_LONG) / 1.5)) + rampOf(behind, sm((out - LIP_LONG) / 3)),
    BERM_ROUND,
  );
  return h + -smin(h - top, 0, BERM_TOE) * (1 - sm((rect - 8) / 5));
};
/** The lip's line, from the front's corner out: x and |z| at `t` metres along it, and the ground before it. */
export const LIP = { x: LIP_X, z: LIP_Z, d: LIP_D, n: LIP_N, long: LIP_LONG };

/**
 * The height of the ground at a lattice node: the natural ground, the trench dug in it, the shell
 * holes in the sand, each bunker's floor level inside its walls (CASEMATE.flat), the earth heaped
 * over its walls and roof behind its wings, and the passage from its back door climbing to the trench.
 */
export const at = (x: number, z: number): number => {
  let h = natural(x, z);
  const d = Math.abs(x - trenchX(z)) / SLANT;
  h -= TRENCH.deep * (1 - sm((d - TRENCH.half) / TRENCH.wall)) * trenchOpen(z);
  for (const [hx, hz, r] of HOLES) {
    const [dx, dz] = [x - hx, z - hz];
    const e = Math.sqrt(dx * dx + dz * dz) / r;
    h += -HOLE.deep * (1 - sm(e)) + HOLE.rim * c1(1 - Math.abs(e - 1.1) / 0.45);
  }
  const [fx0, fx1, fz] = CASEMATE.flat;
  const [ph, px, climbs] = CASEMATE.passage;
  for (let k = 0; k < BUNKERS.length; k++) {
    const [lx, lz] = [x - BUNKERS[k][0], Math.abs(z - BUNKERS[k][1])];
    if (lx >= fx0 - 1e-6 && lx <= fx1 + 1e-6 && lz <= fz + 1e-6) {
      return FLOORS[k];
    }
    // Not down in the rock, in front of the clifftop's edge (a chimney comes as near as 10 m).
    if (h > LIP_Y - 1) {
      h = bermAt(lx, lz, FLOORS[k], h);
    }
    if (lx > fx1 && lx <= px + 1e-6 && lz <= ph + 1e-6) {
      // Level through the back wall, then climbing: the door's 2.2 m clear a standing body (the
      // climb from the inner face left 0.8 m under the lintel at the outer one, and nobody got in).
      h = Math.min(h, FLOORS[k] + Math.max(0, lx - fx1 - CASEMATE.side) * climbs);
    }
  }
  return h;
};

/** Where nobody goes: an ellipse round the play area, which the walls and the depth close first. */
const BOUND: [number, number, number, number] = [23, MID, 192, 105];

/** The landing's relief: the lattice through x = 0, z = 0, no hole. */
export const RELIEF: ReliefDef = {
  hole: [0, 0, 0, 0],
  bound: BOUND,
  cell: CELL,
  at,
};

const W = { relief: raise(RELIEF) } as World;
/** The ground as it is walked on: the lattice in float32, as ground() in relief.ts reads it. */
export const gy = (x: number, z: number): number => ground(W, x, z);
