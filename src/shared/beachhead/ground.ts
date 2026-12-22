// The landing's ground (docs/ASSAULT.md "The blockout"): the seabed, the beach, the hill with its
// three gullies, the bunkers' spurs and floors, the trench under the crest and the shell holes in
// the sand. Only + - * /, Math.sqrt, Math.abs, Math.floor and the integer hash: the host, the
// predictor and the drawing build the same lattice (relief.ts). No DOM, no Node API.
import { noise } from '../maths/noise';
import { ground, raise, type ReliefDef } from '../relief';
import type { World } from '../world';
import { BUNKERS, CASEMATE, CELL, FRAME, GULLIES, GULLY, HILL, MID, TRENCH } from './frame';

const c1 = (t: number) => Math.min(Math.max(t, 0), 1);
const sm = (t: number) => c1(t) * c1(t) * (3 - 2 * c1(t));
/** Perlin's smootherstep: flat at both ends to the second derivative, so no crease shows at a slope's lip or toe. */
const sm5 = (t: number) => {
  const c = c1(t);
  return c * c * c * (c * (6 * c - 15) + 10);
};
/** The lower of a and b, rounded over `k` where they meet (a polynomial smooth minimum). */
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/**
 * The shell holes already in the sand, x, z and radius: hollows a runner crouches or slides in,
 * a rim of thrown sand round each. Between the rows of cover (cover.ts), none in a lane's middle.
 */
export const HOLES: [number, number, number][] = [
  [37, 12, 2.4],
  [38, 47, 2.8],
  [36, 78, 2.2],
  [39, 106, 2.6],
  [46, 30, 2.6],
  [47, 66, 2.3],
  [45, 92, 2.8],
  [55, 8, 2.2],
  [56, 41, 2.6],
  [54, 74, 2.4],
  [57, 112, 2.3],
  [63, 54, 2.2],
  [64, 88, 2.5],
];
/** A shell hole's depth at its middle and its rim's height. */
export const HOLE = { deep: 0.75, rim: 0.3 };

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

/** How much of its crest the hill has climbed at x (0 to 1), at z. */
const climb = (x: number, z: number): number => {
  const [a, b, c] = HILL.share;
  const [b0, b1] = HILL.bluff;
  return (
    a * sm((x - footOf(z)) / HILL.foot) + b * sm((x - b0) / (b1 - b0)) + c * sm((x - b1) / HILL.top)
  );
};

/** The spur a bunker stands on: a swell of the slope round it, highest a little in front of it. */
const SPUR = { high: 3.4, long: 18, wide: 12, ahead: 2 };

/**
 * How far the headlands have risen at x: none by the beach, all behind the hill's foot (x 90 on;
 * the main session, 2026-12-19: their granite walls dwarfed the hill from the sea).
 */
export const headRise = (x: number): number => sm((x - 80) / 20);

/** The ground before the works are dug: the beach, the hill and its spurs, the gullies, the headlands, the dunes. */
export const natural = (x: number, z: number): number => {
  let h = beach(x) + (crestOf(z) - FRAME.sand) * climb(x, z);
  h -= HILL.fall * sm((x - FRAME.plateau) / HILL.back);
  for (const [bx, bz] of BUNKERS) {
    const [u, v] = [(x - bx + SPUR.ahead) / SPUR.long, (z - bz) / SPUR.wide];
    h += SPUR.high * sm(1 - u * u - v * v);
  }
  // The gullies, deepest on the bluff, fading out at the foot and under the crest; never more
  // than half the slope's height over the sand, so that a gully's floor climbs all the way up.
  const { half, deep, from, to, ease } = GULLY;
  // Rounded where the two limits meet, and each wall's profile a smootherstep from the floor's
  // middle out to GULLY.reach, a valley wider than the old walls: soft lips, concave toes, wind-blown (the user,
  // 2026-12-22: "refine the angles on the sides of the dunes, too angular"). The floor's middle,
  // where the legs climb, keeps its depth.
  const depth = Math.max(
    smin(
      deep * sm((x - from) / ease) * (1 - sm((x - to + ease) / ease)),
      0.5 * Math.max(h - FRAME.sand - 0.2, 0),
      GULLY.round,
    ),
    0,
  );
  const inner = half * GULLY.toe;
  for (const g of GULLIES) {
    h -= depth * (1 - sm5((Math.abs(z - g) - inner) / (GULLY.reach - inner)));
  }
  // The headlands: the ground rising into rock past each end of the beach, low by the beach.
  const head = 4 + 5 * headRise(x);
  h += head * sm(-z / 16) + head * sm((z - FRAME.wide) / 16);
  // Low dunes on the upper beach, none on the wet sand.
  h += 0.5 * sm((x - 34) / 14) * (1 - sm((x - 64) / 5)) * (noise(x / 9, z / 9, 63) - 0.5);
  return h;
};

/** Each bunker's floor: the slope's height a little in front of its middle, to a quarter metre. */
export const FLOORS = BUNKERS.map(([bx, bz]) => Math.round(natural(bx - 2, bz) * 4) / 4);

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
    h = bermAt(lx, lz, FLOORS[k], h);
    if (lx > fx1 && lx <= px + 1e-6 && lz <= ph + 1e-6) {
      // Level through the back wall, then climbing: the door's 2.2 m clear a standing body (the
      // climb from the inner face left 0.8 m under the lintel at the outer one, and nobody got in).
      h = Math.min(h, FLOORS[k] + Math.max(0, lx - fx1 - CASEMATE.side) * climbs);
    }
  }
  return h;
};

/** Where nobody goes: an ellipse round the play area, which the walls and the depth close first. */
const BOUND: [number, number, number, number] = [45, MID, 170, 105];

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
