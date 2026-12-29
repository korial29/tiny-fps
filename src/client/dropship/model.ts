// The dropship's meshes, built once a level of detail and a team: the body (hull and
// pods, in the team's paint), the ramp round its hinge, a leg's three pieces, one fan's blades and the position
// lights, each in model space (shared/tactics/dropship/data.ts) for whoever draws it to place.
import type { Vec3 } from '../mesh';
import { lit } from '../caves/ship/kit';
import { arms } from './arms';
import { back } from './back';
import { BACK, GRIME } from './data';
import { flanks } from './flank';
import { fleetOf } from './fleet';
import type { Kind } from './fleet';
import { hull } from './hull';
import { housings, legsOf } from './leg';
import { lights } from './lights';
import { blades, pods } from './pods';
import { ramp } from './ramp';
import { stern } from './stern';

/**
 * All that never moves on it but the pods, at level `lod` (0 far, 2 near, 3 what stands before the player's eyes);
 * `open`, no bay in its mouth.
 */
const body = (out: number[], lod: number, paint: number[], open = false) => {
  const from = out.length;
  hull(out, lod, paint);
  stern(out, lod, open);
  back(out, lod, paint);
  flanks(out, lod, paint);
  arms(out, lod, paint);
  housings(out, lod);
  if (lod) {
    lit(out, from, grime);
  }
};

/** The dirt it flies in: its belly dark, soot behind its exhausts. */
const grime = ([x, y, z]: Vec3) => {
  const { belly, soot } = GRIME;
  const low = Math.min(1, Math.max(0, (y - belly.y[0]) / (belly.y[1] - belly.y[0])));
  const e = BACK.exhaust;
  const aft = z > e.z[1] - 0.1 ? Math.exp(-(((Math.abs(x) - e.x) / soot.w) ** 2)) : 0;
  const k = (belly.k + (1 - belly.k) * low) * (1 - soot.k * aft * +(y > soot.y));
  return [k, k, k];
};

/** The Terrans' ship. */
export const TERRAN: Kind = { body, pods, ramp, legs: legsOf, blades, lights };
export const { shipOf, shipWarmups } = fleetOf(TERRAN);
