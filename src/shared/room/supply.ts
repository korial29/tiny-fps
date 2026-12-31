// Whom the racks and the pick-ups serve (the user, 2026-12-24): everyone, but in a tactics match a
// hero his commander plays by hand alone (Tab, Player.driven). The troops, an AI's side and a hero
// his squad's bot plays walk over them, their reserves endless instead (tactics/supply.ts). Per
// player, so the map, its packs' bits and their return times are every other mode's. No DOM.
import type { Kit } from '../kit';
import type { Room } from '../room';
import { isGuard } from '../survival/crawler/kits';
import type { Player } from './shared';

/** Whether `p` takes from the racks and the packs of `room`. */
export const served = (room: Pick<Room, 'tactics'>, p: Pick<Player, 'driven'>): boolean =>
  !room.tactics || p.driven === true;

/**
 * Whether `p` leaves the health packs, the vests and the double damages to the players, even walking
 * over them: the Dictator's guards in his own fight, in any room (the user, 2026-12-31). The caves' guards take them.
 */
export const spares = (room: Pick<Room, 'ctf'>, p: Pick<Player, 'info'>): boolean =>
  !!room.ctf.boss && isGuard(p.info);

/** His kit as he steps and thinks: past the racks when they do not serve him. */
export const kitted = (room: Room, p: Player): Kit =>
  served(room, p) ? room.kit(p) : { ...room.kit(p), racks: false };
