// The barbed wire's cuts in the room (assault/wire.ts; the user, 2026-12-22): a body caught in it
// loses WIRE_HP each second he has spent there, both teams, every class, no killer.
import { TICK_HZ } from '../constants/core';
import { WIRE_HP } from '../assault/data';
import { wireAt } from '../assault/wire';
import { MODE } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

/**
 * One tick of the wire, after the landing's (room/assault.ts): the ticks each player has been caught
 * for, in all since he last came up (stepping out for a moment starts no fresh second), and WIRE_HP
 * off each TICK_HZ of them.
 */
export const cutByWire = (room: Room, players: readonly Player[]): void => {
  if (!room.world.def.assault?.wires) {
    return;
  }
  for (const p of players) {
    if (p.state.down) {
      p.wire = 0;
    } else if (p.state.mode !== MODE.RIDE && wireAt(room.world, p.state)) {
      p.wire = (p.wire ?? 0) + 1;
      if (p.wire % TICK_HZ === 0) {
        room.harm(p, WIRE_HP);
      }
    }
  }
};
