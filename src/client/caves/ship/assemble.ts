// A faction's ship on the caves' place, from its makers (client/dropship/): at its finest, its bay open and furnished.
import { PIVOT, podFrames } from '../../dropship/pods';
import { drawnBy } from '../../dropship/fleet';
import type { Kind } from '../../dropship/fleet';
import { along } from '../../shape/vec';
import type { Slices } from '../../shape/slices';
import { about } from './kit';
import type { EvacShip } from './types';

/** The level of detail of what stands before his eyes. */
const FINE = 3;

export function* assembled(
  kind: Kind,
  paint: number[],
  /** Its position lights' colour. */
  glow: number[],
  /** Its inside and its emblems. */
  more: (still: number[]) => void,
): Slices<EvacShip> {
  const still: number[] = [];
  kind.body(still, FINE, paint, true);
  yield;
  const each: number[][] = podFrames().map(() => []);
  kind.pods(still, FINE, paint, each);
  yield;
  more(still);
  yield;
  const rotors = podFrames().map(({ c, axes }) => ({
    c: along(c, axes[1], PIVOT),
    axes,
    way: (c[0] > 0 ? 1 : -1) as 1 | -1,
  }));
  return {
    still,
    pods: each.map((v, i) => about(v, rotors[i].c)),
    ramp: drawnBy(o => kind.ramp(o, FINE, paint)),
    legs: kind.legs(FINE, paint),
    rotor: kind.blades(FINE),
    rotors,
    lights: drawnBy(o => kind.lights(o, glow, FINE)),
  };
}
