// `leave` (docs/CAVES.md "The way out"): the ship goes with him aboard, seen from the clearing's edge.
import type { World } from '../../../shared/world';
import { boards } from '../ship/boarding';
import { flightAt, seenFrom, watchAt } from '../ship/flight';
import { layFlown, whoseShip } from '../ship/stand';
import { createWash } from '../ship/wash';
import type { Act } from './types';

export const createLeave = (world: World): Act => {
  const { ship } = world.def.caves!;
  const wash = createWash(ship);
  return {
    view: t => watchAt(ship, t, whoseShip()),
    self: (t, me) => boards(ship, t, me),
    draw({ v, pieces, eye, t }) {
      const { berth, motion } = flightAt(ship, t, whoseShip());
      layFlown(pieces, seenFrom(eye, berth), motion);
      wash(v, eye, t, whoseShip());
    },
  };
};
