// The Terrans' evacuation ship: the tactics' transport at its finest (client/dropship/), its bay open.
import { ROLE } from '../../../shared/kit';
import { BACK } from '../../dropship/data';
import { legsOf } from '../../dropship/leg';
import { lights } from '../../dropship/lights';
import { body, paintOf } from '../../dropship/model';
import { PIVOT, blades, podFrames, pods } from '../../dropship/pods';
import { ramp } from '../../dropship/ramp';
import { teamRgb } from '../../flag/flag';
import { along } from '../../shape/vec';
import type { Slices } from '../../shape/slices';
import { cabin } from './cabin';
import { TERRAN as T } from './data';
import { about, crest } from './kit';
import type { EvacShip } from './types';

/** The Terrans' blue: the tactics' second side. */
const BLUE = 1;
/** The level of detail of what stands before his eyes. */
const FINE = 3;

export function* terran(): Slices<EvacShip> {
  const paint = paintOf(BLUE);
  const still: number[] = [];
  body(still, FINE, paint, true);
  yield;
  const each: number[][] = podFrames().map(() => []);
  pods(still, FINE, paint, each);
  yield;
  cabin(still, {
    ...T,
    door: T.frame,
    lamp: [1.7, 0.42, 0.3],
    bays: 5,
  });
  // The star on its back, for who looks down on it.
  const { star, hump } = BACK;
  crest(still, ROLE.MARINE, [0, hump[1][1] + 0.004, star.z], [1, 0, 0], [0, 0, -1], star.r);
  const build = (f: (out: number[]) => void) => {
    const out: number[] = [];
    f(out);
    return out;
  };
  const rotors = podFrames().map(({ c, axes }) => ({
    c: along(c, axes[1], PIVOT),
    axes,
    way: (c[0] > 0 ? 1 : -1) as 1 | -1,
  }));
  return {
    still,
    pods: each.map((v, i) => about(v, rotors[i].c)),
    ramp: build(o => ramp(o, FINE, paint)),
    legs: legsOf(FINE, paint),
    rotor: blades(FINE),
    rotors,
    lights: build(o => lights(o, teamRgb(BLUE), FINE)),
  };
}
