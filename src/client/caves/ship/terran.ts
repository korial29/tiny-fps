// The Terrans' evacuation ship: the tactics' transport as the user approved it (client/dropship/), its bay open.
import { ROLE } from '../../../shared/kit';
import { PAINT_K, POD_H } from '../../../shared/tactics/dropship/data';
import { gear, lights, ramp } from '../../dropship/gear';
import { hull, stern } from '../../dropship/hull';
import { blades, podFrames, pods } from '../../dropship/pods';
import { teamRgb } from '../../flag/flag';
import { along } from '../../shape/vec';
import type { Slices } from '../../shape/slices';
import { cabin, mouthFrame } from './cabin';
import { MOUTH, TERRAN as T } from './data';
import { about, crest, sternWall } from './kit';
import type { EvacShip } from './types';

/** The Terrans' blue: the tactics' second side. */
const BLUE = 1;

export function* terran(): Slices<EvacShip> {
  const rgb = teamRgb(BLUE);
  const paint = rgb.map(c => c * PAINT_K);
  const still: number[] = [];
  hull(still, 2, paint, true);
  const each: number[][] = podFrames().map(() => []);
  pods(still, 2, paint, each);
  gear(still, 2);
  yield;
  const { at, z } = stern();
  sternWall(
    still,
    at.map(([x, y]) => [x, y]),
    z,
    MOUTH,
    T.wall,
  );
  mouthFrame(still, z + 0.02, T.frame, T.dark);
  cabin(still, {
    ...T,
    door: T.frame,
    lamp: [1.7, 0.42, 0.3],
    bays: 5,
  });
  // The star on its back, for who looks down on it.
  crest(still, ROLE.MARINE, [0, 3.885, 1.6], [1, 0, 0], [0, 0, -1], 0.62);
  const build = (f: (out: number[]) => void) => {
    const out: number[] = [];
    f(out);
    return out;
  };
  const rotors = podFrames().map(({ c, axes }) => ({
    c: along(c, axes[1], POD_H * 0.05),
    axes,
    way: (c[0] > 0 ? 1 : -1) as 1 | -1,
  }));
  return {
    still,
    pods: each.map((v, i) => about(v, rotors[i].c)),
    ramp: build(o => ramp(o, 2)),
    rotor: blades(),
    rotors,
    lights: build(o => lights(o, rgb, 2)),
  };
}
