import type { Vec3 } from '../../mesh';
import type { Out } from '../../station/kit';
import { sl, STEEL, WOOD } from './constants';

/** A chair at (x, z) on the floor y, its back toward `bx`, `bz` (one of them 0). */
export const chair = (
  o: Out,
  x: number,
  z: number,
  y: number,
  bx: number,
  bz: number,
  rgb = WOOD,
) => {
  for (const dx of [-0.2, 0.2]) {
    for (const dz of [-0.2, 0.2]) {
      sl(o, [x + dx - 0.02, y, z + dz - 0.02], [x + dx + 0.02, y + 0.45, z + dz + 0.02], STEEL);
    }
  }
  sl(o, [x - 0.23, y + 0.45, z - 0.23], [x + 0.23, y + 0.5, z + 0.23], rgb);
  const [cx, cz] = [x + bx * 0.22, z + bz * 0.22];
  const [hx, hz] = bx ? [0.02, 0.23] : [0.23, 0.02];
  sl(o, [cx - hx, y + 0.5, cz - hz], [cx + hx, y + 0.95, cz + hz], rgb);
};

/** A table at x0..x1, z0..z1 on the floor y, its top at y + h. */
export const table = (o: Out, [x0, z0, x1, z1]: number[], y: number, h: number, top = WOOD) => {
  for (const x of [x0 + 0.06, x1 - 0.06]) {
    for (const z of [z0 + 0.06, z1 - 0.06]) {
      sl(o, [x - 0.03, y, z - 0.03], [x + 0.03, y + h - 0.04, z + 0.03], STEEL);
    }
  }
  sl(o, [x0, y + h - 0.04, z0], [x1, y + h, z1], top);
};

export type Put = (
  ua: number,
  ub: number,
  da: number,
  db: number,
  ya: number,
  yb: number,
  c: number[],
) => void;

/**
 * Shelves against a wall, u0 to u1 along it, `at` placing a point u along the wall, d out of it
 * and y up; from y up to y + h, n boards, 0.4 m deep, `fill` stocking each board but the top.
 */
export const shelves = (
  o: Out,
  at: (u: number, d: number, y: number) => Vec3,
  u0: number,
  u1: number,
  y: number,
  h: number,
  n: number,
  fill: (put: Put, yy: number, k: number) => void,
  rgb = STEEL,
) => {
  const put: Put = (ua, ub, da, db, ya, yb, c) => sl(o, at(ua, da, ya), at(ub, db, yb), c);
  for (const u of [u0, u1 - 0.04]) {
    put(u, u + 0.04, 0, 0.4, y, y + h, rgb);
  }
  for (let k = 0; k < n; k++) {
    const yy = y + 0.08 + (k * (h - 0.12)) / (n - 1);
    put(u0, u1, 0, 0.4, yy - 0.03, yy, rgb);
    if (k < n - 1) {
      fill(put, yy, k);
    }
  }
};
