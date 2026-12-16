// The routes of a generated Tranquility, one by crossing of the rille (the user, 2026-12-16: bots
// only captured on generated maps once they had route legs with rush): out of the dome's door,
// down the field's lane and over the crossing to blue's side; and home from where blue's crossing
// comes down on red's side, up the lane to the door. Blue's are their mirror. The bots' mesh links
// each as its route's (nav/build.ts), so a team's bots spread over the crossings.
// No DOM, no Node API.
import { mirror } from '../../routes/legs';
import type { Leg } from '../../routes/legs';
import { run } from './rille';
import type { Field, Rille } from './types';

type Vec3 = [number, number, number];

/** A route's chain of legs from `from`, as the mesh links it. */
export interface Chain {
  from: Vec3;
  legs: Leg[];
}

/** By crossing: red's way out and home, then blue's, their mirror across the centre line. */
export const routes = (r: Rille, f: Field): Chain[][] =>
  r.crossings.map((c, k) => {
    const [door, trunk, turn, start] = f.lanes[k];
    // Blue's legs over this crossing come down here, its mirror.
    const back: Vec3 = [c.end[0], 0, 280 - c.end[1]];
    const red: Chain[] = [
      {
        from: [door[0], 0, door[1]],
        legs: [run(...trunk), run(...turn), run(...start), ...c.legs],
      },
      {
        from: back,
        legs: [
          ...(back[0] === start[0] && back[2] === start[1] ? [] : [run(...start)]),
          run(...turn),
          run(...trunk),
          run(...door),
        ],
      },
    ];
    return [
      ...red,
      ...red.map(({ from: [x, y, z], legs }) => ({
        from: [x, y, 280 - z] as Vec3,
        legs: legs.map(l => mirror(l, 280)),
      })),
    ];
  });
