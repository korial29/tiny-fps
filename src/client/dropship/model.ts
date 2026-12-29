// The dropship's meshes, built once a level of detail and a team: the body (hull and
// pods, in the team's paint), the ramp round its hinge, a leg's three pieces, one fan's blades and the position
// lights, each in model space (shared/tactics/dropship/data.ts) for whoever draws it to place.
import type { Vec3 } from '../mesh';
import { lit } from '../caves/ship/kit';
import { teamRgb } from '../flag/flag';
import { PAINT_K } from '../../shared/tactics/dropship/data';
import { arms } from './arms';
import { back } from './back';
import { BACK, GRIME } from './data';
import { flanks } from './flank';
import { hull } from './hull';
import { housings, legsOf } from './leg';
import type { Legs } from './legs';
import { lights } from './lights';
import { blades, pods } from './pods';
import { ramp } from './ramp';
import { stern } from './stern';

export interface Ship {
  body: number[];
  ramp: number[];
  legs: Legs;
  blades: number[];
  lights: number[];
}

/** The team's colour as its paint on armour. */
export const paintOf = (team: number) => teamRgb(team).map(c => c * PAINT_K);

/**
 * All that never moves on it but the pods, at level `lod` (0 far, 2 near, 3 what stands before the player's eyes);
 * `open`, no bay in its mouth.
 */
export const body = (out: number[], lod: number, paint: number[], open = false) => {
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

const made = new Map<string, Ship>();

const build = (f: (out: number[]) => void) => {
  const out: number[] = [];
  f(out);
  return out;
};

/** The ship at level `lod` (0 far, 2 near; 1 is the near one) in `team`'s colours, built once. */
export const shipOf = (lod: number, team: number): Ship => {
  const key = `${lod ? 2 : 0} ${team}`;
  let s = made.get(key);
  if (!s) {
    const l = lod ? 2 : 0;
    const paint = paintOf(team);
    s = {
      body: build(out => {
        body(out, l, paint);
        pods(out, l, paint);
      }),
      ramp: build(out => ramp(out, l, paint)),
      legs: legsOf(l, paint),
      blades: l ? blades() : [],
      lights: build(out => lights(out, teamRgb(team), l)),
    };
    made.set(key, s);
  }
  return s;
};

/** Each ship the match can show (both levels of detail, both teams), a build to run ahead (view.ts, in idle time). */
export const shipWarmups = (): (() => Ship)[] =>
  [0, 2].flatMap(lod => [0, 1].map(team => () => shipOf(lod, team)));
