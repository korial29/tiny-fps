// The trenches' shape (trenches.ts): their floors as rectangles and rounds, which nodes of the relief
// they dig and how deep, and how far a point is from them. The nodes are CELL apart, so the relief alone
// makes a ditch any body walks out of: every node of the squares a floor touches is dug, and the boxes
// of parapet.ts stand on the slope past the floor's edge as its walls. Only + - * / and Math.sqrt.
import { BUNKERS, CELL, FLOOR } from './frame';
import { COMMS, DIG, FRONT, PASSAGE, RAMPS, ROUNDS, SAP, TILT } from './trenches';

export type Rect = [x0: number, z0: number, x1: number, z1: number];

/** The half width of the trench along x = `x`, or of any that runs along x. */
const wide = (x?: number): number => (x === SAP.x ? SAP.half : DIG.half);
/** Where a ramp takes over from a level floor, which ends there. */
const TOPS = new Set(RAMPS.map(([from]) => `${from}`));

/** The floor round the leg from a to b: past each end by the half width of what it meets there, `open` ends left at the point. */
const span = (a: number[], b: number[], open = (end: number[]) => TOPS.has(`${end}`)): Rect => {
  const [p, q] = a[0] + a[1] < b[0] + b[1] ? [a, b] : [b, a];
  if (p[0] === q[0]) {
    const w = wide(p[0]);
    const [u, v] = [p, q].map(e => (open(e) ? 0 : DIG.half));
    return [p[0] - w, p[1] - u, p[0] + w, q[1] + v];
  }
  const [u, v] = [p, q].map(e => (open(e) ? 0 : wide(e[0])));
  return [p[0] - u, p[1] - DIG.half, q[0] + v, p[1] + DIG.half];
};
const legs = (line: number[][]): Rect[] => line.slice(1).map((p, k) => span(line[k], p));

/** The level floors, DIG.deep under the ground. */
export const RUNS: Rect[] = [FRONT, ...COMMS].flatMap(legs);
/** The ramps' floors. */
export const RISES: Rect[] = RAMPS.map(([a, b]) => span(a, b, () => true));
/** The passages' floors, a wide one by the door and a narrow one on to the front trench, a bunker each. */
export const HALLS: Rect[] = BUNKERS.flatMap(([bx, bz], k): Rect[] => [
  [bx + PASSAGE.from, bz - 2, bx + PASSAGE.wide, bz + 2],
  [bx + PASSAGE.wide, bz - PASSAGE.half, bx + PASSAGE.to[k], bz + PASSAGE.half],
]);
/** Every floor but the rounds'. */
export const FLOORS: Rect[] = [...RUNS, ...RISES, ...HALLS];

/** Metres from (x, z) to the rectangle, 0 in it. */
export const off = ([x0, z0, x1, z1]: Rect, x: number, z: number): number => {
  const [dx, dz] = [Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)];
  return Math.sqrt(dx * dx + dz * dz);
};
/** Metres from (x, z) to the nearest floor of the network, 0 on it. */
export const offTrench = (x: number, z: number): number => {
  let d = Infinity;
  for (const r of FLOORS) {
    d = Math.min(d, off(r, x, z));
  }
  for (const { at, r } of ROUNDS) {
    d = Math.min(d, Math.sqrt((x - at[0]) * (x - at[0]) + (z - at[1]) * (z - at[1])) - r);
  }
  return Math.max(d, 0);
};

/** Whether the node (x, z) is a corner of a square of the lattice that the floor `r` touches. */
const digs = ([x0, z0, x1, z1]: Rect, x: number, z: number): boolean =>
  x > x0 - CELL && x < x1 + CELL && z > z0 - CELL && z < z1 + CELL;

/**
 * The height of the trenches' floor at the node (x, z), Infinity where they do not dig it; `ground`
 * the ground's height before they were dug.
 */
export const floorOf = (x: number, z: number, ground: (x: number, z: number) => number): number => {
  let h = Infinity;
  for (const { at, r } of ROUNDS) {
    const [dx, dz] = [Math.abs(x - at[0]), Math.abs(z - at[1])];
    // The square's corner nearest the round's middle is within it.
    const [nx, nz] = [Math.max(dx - CELL, 0), Math.max(dz - CELL, 0)];
    if (nx * nx + nz * nz < r * r) {
      const mid = ground(at[0], at[1]);
      h = Math.min(h, mid + TILT * (ground(x, z) - mid) - DIG.deep);
    }
  }
  if (h < Infinity) {
    return h;
  }
  for (const r of RUNS) {
    if (digs(r, x, z)) {
      return ground(x, z) - DIG.deep;
    }
  }
  RAMPS.forEach(([[ax, az], [bx, bz]], k) => {
    if (digs(RISES[k], x, z)) {
      const l = Math.abs(bx - ax) + Math.abs(bz - az);
      const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l);
      h = Math.min(h, ground(x, z) - DIG.deep * Math.min(Math.max(1 - t, 0), 1));
    }
  });
  BUNKERS.forEach(([bx], k) => {
    const to = PASSAGE.to[k];
    if (x > bx + PASSAGE.from && (digs(HALLS[2 * k], x, z) || digs(HALLS[2 * k + 1], x, z))) {
      const t = Math.min(Math.max((x - bx - PASSAGE.level) / (to - PASSAGE.level), 0), 1);
      // Behind the back wall only: before it the casemate's own floor and berm (ground.ts).
      h = Math.min(h, FLOOR + (ground(bx + to, z) - DIG.deep - FLOOR) * t);
    }
  });
  return h;
};
