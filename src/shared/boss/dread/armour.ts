// The Dreadnought's armour (docs/DREADNOUGHT.md "The body"): which plate a hit falls on, by the side it
// comes from, and what goes through. Pure: the room takes the damage by it, the client may tell a spark by it.
import { turn } from '../../bot/geometry';
import { ACT, PHASE } from '../data';
import { BACK_ARC, FRONT_ARC, PLATE, RATE } from './data';

/** Its acts that lay it bare all round: overheated, on its knee, stunned. */
const OPEN: ReadonlySet<number> = new Set([ACT.VENT, ACT.KNEEL, ACT.BROKEN]);

/**
 * The plate a hit from the bearing `from` (radians, a yaw from its axis) falls on, `yaw` its look. In CORE
 * its front plates are gone: the reactor is bare in its chest as in its back.
 */
export const plateOf = (
  { phase, act }: { phase: number; act: number },
  yaw: number,
  from: number,
): number => {
  const off = Math.abs(turn(yaw, from));
  if (OPEN.has(act) || off >= Math.PI - BACK_ARC) {
    return PLATE.BARE;
  }
  return off > FRONT_ARC ? PLATE.SIDE : phase === PHASE.CORE ? PLATE.BARE : PLATE.FRONT;
};

/** The share of a hit that goes through a plate. */
export const through = (plate: number): number => RATE[plate] ?? 1;
