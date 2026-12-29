// `leave` (docs/CAVES.md "The way out"): the ship goes with him aboard, seen from the clearing's edge.
import type { World } from '../../../shared/world';
import { flightAt, watchAt } from '../ship/flight';
import { layFlown } from '../ship/stand';
import type { Act } from './types';

export const createLeave = (world: World): Act => {
  const { ship } = world.def.caves!;
  return {
    view: t => watchAt(ship, t),
    draw({ pieces, t }) {
      const { berth, motion } = flightAt(ship, t);
      layFlown(pieces, berth, motion);
    },
  };
};
