// The dropship's meshes, built once a level of detail and a team: the body (hull, pods, gear, in
// the team's paint), the ramp round its hinge, one fan's blades and the position lights, each in
// model space (data.ts) for draw.ts to place.
import { teamRgb } from '../../../src/client/flag/flag';
import { PAINT_K } from '../../../src/shared/tactics/dropship/data';
import { gear, lights, ramp } from './gear';
import { hull } from './hull';
import { blades, pods } from './pods';

export interface Ship {
  body: number[];
  ramp: number[];
  blades: number[];
  lights: number[];
}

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
    const rgb = teamRgb(team);
    const paint = rgb.map(c => c * PAINT_K);
    s = {
      body: build(out => {
        hull(out, l, paint);
        pods(out, l, paint);
        gear(out, l);
      }),
      ramp: build(out => ramp(out, l)),
      blades: l ? blades() : [],
      lights: build(out => lights(out, rgb, l)),
    };
    made.set(key, s);
  }
  return s;
};

/** Each ship the match can show (both levels of detail, both teams), a build to run ahead (view.ts, in idle time). */
export const shipWarmups = (): (() => Ship)[] =>
  [0, 2].flatMap(lod => [0, 1].map(team => () => shipOf(lod, team)));
