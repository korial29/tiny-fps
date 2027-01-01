// The wreck's two pieces among the den's covers (docs/JARL.md), made bulwarks by the Krigare: a frame of steel
// clamped to their sides, a shield of armour and claw marks of paint between its posts. What stands out of the
// pieces' boxes (shared/den/data.ts CASE, SLAB) is under a hand's width.
import { CASE, SLAB } from '../../shared/den/data';
import { gy } from '../hulk/common';
import { WALL } from './data';
import { STEEL, bolt, claws, cutRect, facing, lamp, plate, plating, rect, spear } from './steel';
import type { To } from './steel';

/** Metres between two posts, about. */
const BAY = 1.35;

/** A shield of armour about (x, y), a chevron of light on it. */
const shield = (to: To, x: number, y: number, z: number) => {
  plate(
    to,
    [
      [x, y - 0.95],
      [x + 0.46, y - 0.45],
      [x + 0.5, y + 0.55],
      [x + 0.3, y + 0.8],
      [x - 0.3, y + 0.8],
      [x - 0.5, y + 0.55],
      [x - 0.46, y - 0.45],
    ],
    { z, deep: 0.07, cut: 0.045, m: plating(WALL.light) },
  );
  for (const e of [-1, 1]) {
    lamp(to, [x + e * 0.3, y + 0.35], [x, y - 0.1], z + 0.075, 0.055);
    bolt(to, [x + e * 0.3, y + 0.6], z + 0.07, 0.045);
  }
};

/** A piece's frame: `proud` where its own ribs end, out of its box. */
const bulwark = ([x0, z0, x1, z1, high]: readonly number[], proud: number, seed: number) => {
  const g = gy((x0 + x1) / 2, (z0 + z1) / 2);
  const [l, d] = [x1 - x0, z1 - z0];
  const bays = Math.round(l / BAY);
  for (const s of [-1, 1]) {
    const to = facing([(x0 + x1) / 2, g, s < 0 ? z0 : z1], [0, 0, s]);
    for (let i = 0; i <= bays; i++) {
      const x = l * (i / bays - 0.5);
      plate(to, rect(x - 0.1, -0.4, x + 0.1, high + 0.12), { z: -0.1, deep: 0.1 + proud + 0.05 });
      bolt(to, [x, 0.3 * high], proud + 0.05, 0.05);
      if (i % 2 === 0) {
        spear(to, x, high + 0.1, 0.5, 0.11, 0);
      }
    }
    for (const v of [0.12, 0.9]) {
      plate(to, rect(-l / 2 - 0.1, high * v - 0.07, l / 2 + 0.1, high * v + 0.07), {
        z: 0,
        deep: proud + 0.03,
        cut: 0.03,
      });
    }
    for (let i = 0; i < bays; i++) {
      const x = l * ((i + 0.5) / bays - 0.5);
      const kind = (i + seed + (s > 0 ? 2 : 0)) % 4;
      if (kind === 0) {
        shield(to, x, high * 0.5, proud - 0.01);
      } else if (kind === 2) {
        claws(to, [x, high * 0.5], proud + 0.02, 0.9, i + seed);
      }
    }
    if (d > 1) {
      // The case's ends: a door of armour over each.
      const end = facing([s < 0 ? x0 : x1, g, (z0 + z1) / 2], [s, 0, 0]);
      plate(end, cutRect(-d / 2 + 0.16, 0.15, d / 2 - 0.16, high - 0.15, 0.22), {
        z: 0,
        deep: 0.09,
        cut: 0.05,
        m: plating(WALL.light),
      });
      plate(end, cutRect(-0.62, 0.95, 0.62, 2.05, 0.2), { z: 0.08, deep: 0.05, m: STEEL });
      claws(end, [-0.05, 1.5], 0.135, 0.6, seed + 9);
      lamp(end, [-0.7, 2.42], [0.7, 2.42], 0.096, 0.06);
      for (const [u, v] of rect(-0.85, 0.45, 0.85, high - 0.45)) {
        bolt(end, [u, v], 0.09, 0.055);
      }
    }
  }
};

export const bulwarks = () => {
  // The case's ribs stand 5 cm out of its box (hulk/debris.ts container).
  bulwark(CASE, 0.05, 1);
  bulwark(SLAB, 0.04, 2);
};
