// The landing's trees and undergrowth (the user, 2026-12-21: "add trees and vegetation" on the
// hills): palms, ferns and banana plants, Landfall's own, where the fight does not go. On the
// headlands' flanks, behind the trench, on the plateau's ends and in the defenders' rear; never on
// the slope the bunkers' guns sweep, in a gully, on a leg climbed from the beach (beachhead.test.ts),
// in the trench, round the command post or by a spawn, a rack or a pickup (`keep`). A palm's trunk
// is solid (a ghost box a body meets); the undergrowth is drawn only. Placed from the integer hash:
// the host and every client agree. No DOM, no Node API.
import { GUN_PITCH } from '../assault/data';
import { box, ghost } from '../beach/boxes';
import { WOOD } from '../beach/constants';
import { hash } from '../maths/hash';
import type { Brush } from '../world';
import { BUNKERS, CASEMATE, FRAME, GULLIES, GULLY, POST, SEAWALL } from './frame';
import { FLOORS, gy, trenchX } from './ground';
import { CP, GUN, HEADLANDS } from './works';

/**
 * Where trees and plants may stand: x from `from` (past the seawall's foot) to `to` (short of the
 * rear's wall), z within `edge` of the headlands' walls; under every line from a bunker's gun to
 * the sand at the seawall (sight()), by `under` m, a crown reaching `crown` m toward the sea from
 * its trunk, and in its dead ground. Metres kept from a gully's
 * wall, from the trench's line, from a bunker's middle and along its passage, from the command
 * post's ring, from the legs and from a `keep` point; and the rear's yard (x0, z0, x1, z1), where
 * the defenders spawn and arm, kept bare.
 */
export const FLORA = {
  from: 78,
  to: 173,
  edge: 4,
  under: 0.6,
  crown: 4,
  dead: (3 * Math.PI) / 180,
  gully: 1,
  trench: 5,
  bunker: 14,
  passage: [124, 5],
  post: 6,
  leg: 4,
  keep: 4,
  yard: [150, 34, 174, 86],
};

/** The legs climbed from the beach (beachhead.test.ts): from each gully's head to the command post. */
const LEGS: [number, number, number, number][] = GULLIES.map(g => [124, g, POST[0] - 6, POST[1]]);

const seg = (x: number, z: number, [ax, az, bx, bz]: number[]) => {
  const [dx, dz] = [bx - ax, bz - az];
  const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0), 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

/** The bunkers' guns' muzzles' places: x, y and z (level.ts AssaultDef's guns). */
const GUNS = BUNKERS.map(([bx, bz], k) => [
  bx + CASEMATE.inside[0] + GUN.back,
  FLOORS[k] + GUN.up,
  bz,
]);

/**
 * Whether something `high` m over the ground at (x, z) leaves every gun its view of the beach and
 * hides nobody from it: on each gun's bearing through it that reaches the seawall within the beach,
 * its top (and its crown, FLORA.crown m further on) stays FLORA.under m below the line from the gun
 * to the sand there, and in the gun's dead ground, more than FLORA.dead under the most it looks
 * down (GUN_PITCH): the slope under the spur it never sees.
 */
export const sight = (x: number, z: number, high: number): boolean => {
  const top = gy(x, z) + high;
  return GUNS.every(([gx, gyy, gz]) => {
    const [dx, dz] = [x - gx, z - gz];
    if (dx >= 0) {
      return true;
    }
    const k = (SEAWALL.x - gx) / dx;
    const zw = gz + dz * k;
    if (k <= 1 || zw < 0 || zw > FRAME.wide) {
      return true;
    }
    const d = Math.hypot(dx, dz);
    const dw = d * k;
    const near = Math.min(d + FLORA.crown, dw);
    return (
      top + FLORA.under < gyy - ((gyy - FRAME.sand) * near) / dw &&
      gyy - top > Math.tan(GUN_PITCH + FLORA.dead) * d
    );
  });
};

/** Whether (x, z) is clear for a plant `high` m tall, `m` metres more kept from everything. */
export const open = (
  x: number,
  z: number,
  keep: readonly number[][],
  high: number,
  m = 0,
): boolean => {
  const f = FLORA;
  if (x < f.from || x > f.to || z < f.edge || z > FRAME.wide - f.edge) {
    return false;
  }
  if (!sight(x, z, high)) {
    return false;
  }
  if (
    x < GULLY.to + 4 &&
    GULLIES.some(g => Math.abs(z - g) < GULLY.half + GULLY.wall + f.gully + m)
  ) {
    return false;
  }
  if (Math.abs(x - trenchX(z)) < f.trench + m && z > 2 && z < FRAME.wide - 2) {
    return false;
  }
  for (const [bx, bz] of BUNKERS) {
    if (Math.hypot(x - bx, z - bz) < f.bunker + m) {
      return false;
    }
    if (x > bx && x < f.passage[0] && Math.abs(z - bz) < f.passage[1] + m) {
      return false;
    }
  }
  if (Math.hypot(x - POST[0], z - POST[1]) < CP.ring + f.post + m) {
    return false;
  }
  if (LEGS.some(l => seg(x, z, l) < f.leg + m)) {
    return false;
  }
  if (keep.some(([kx, kz]) => Math.hypot(x - kx, z - kz) < f.keep + m)) {
    return false;
  }
  const [x0, z0, x1, z1] = f.yard;
  if (x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m) {
    return false;
  }
  // Out of the headlands' rocks.
  return HEADLANDS.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + 0.5 + m);
};

/**
 * The palms, x, z, the trunk's radius, a seed and a size: one at most in each `cell` m square,
 * shaken in it, a few squares left empty; at least `gap` m apart; `high` m tall at size 1, to the
 * crown's top (client/palms/build.ts: 9 to 14 m of trunk at its level of detail 1).
 */
export const PALMS = { cell: 5, gap: 4, empty: 0.25, r: [0.22, 0.32], size: [0.75, 1.1], high: 16 };
/**
 * The undergrowth: a plant at most in each `cell` m square, `empty` of the squares left bare; `high`
 * m to its fronds' tips.
 */
export const PLANTS = { cell: 2.6, empty: 0.45, high: 1.9 };

/** The palms where `open()` allows them, `keep` the points kept clear. */
export const palmsOf = (keep: readonly number[][]): number[][] => {
  const out: number[][] = [];
  const { cell, gap, empty, r, size, high } = PALMS;
  for (let i = 0; i * cell < FLORA.to - FLORA.from + cell; i++) {
    for (let j = 0; j * cell < FRAME.wide; j++) {
      const h = (k: number) => hash(i * 64 + j, k, 131);
      if (h(0) < empty) {
        continue;
      }
      const [x, z] = [FLORA.from + (i + 0.15 + 0.7 * h(1)) * cell, (j + 0.15 + 0.7 * h(2)) * cell];
      const k = size[0] + (size[1] - size[0]) * h(4);
      if (!open(x, z, keep, high * k, 1) || out.some(([u, v]) => Math.hypot(u - x, v - z) < gap)) {
        continue;
      }
      out.push([x, z, r[0] + (r[1] - r[0]) * h(3), 9100 + i * 64 + j, k]);
    }
  }
  return out;
};

/** The undergrowth where `open()` allows it, x, z, kind (0 a fern, 1 a banana plant) and a seed. */
export const plantsOf = (keep: readonly number[][]): [number, number, number, number][] => {
  const out: [number, number, number, number][] = [];
  const { cell, empty } = PLANTS;
  for (let i = 0; i * cell < FLORA.to - FLORA.from + cell; i++) {
    for (let j = 0; j * cell < FRAME.wide; j++) {
      const h = (k: number) => hash(i * 128 + j, k, 137);
      if (h(0) < empty) {
        continue;
      }
      const [x, z] = [FLORA.from + (i + h(1)) * cell, (j + h(2)) * cell];
      if (open(x, z, keep, PLANTS.high)) {
        out.push([x, z, +(h(3) < 0.3), 40000 + i * 128 + j]);
      }
    }
  }
  return out;
};

/** A palm's trunk as a body meets it: from under the ground to over a head. */
export const trunkBox = ([x, z, r]: readonly number[]): Brush => {
  const g = gy(x, z);
  return ghost(box(x - r, g - 1, z - r, x + r, g + 4, z + r, WOOD));
};
