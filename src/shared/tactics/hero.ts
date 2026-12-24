// The hero's sight while the tactics view is on (moved out of tactics.ts, 2026-12-20): what his
// squad's bot sees to play him, as the room's bots see (src/shared/bot). No DOM.
import type { Seen, Sight } from '../bot/index';
import type { Room } from '../room';
import { byHand } from '../room/shared';
import { kitted } from '../room/supply';

type Player = ReturnType<Room['players']>[number];

/** A player as a bot sees him. */
const seen = (q: Player): Seen => ({
  id: q.info.id,
  team: q.info.team,
  state: q.state,
  ...(q.bot ? { bot: true } : {}),
  ...(byHand(q) ? { byHand: true } : {}),
});

/** What `me` sees of the room, `everyone` the room's players, his squad's order with it. */
export const heroSight = (room: Room, me: Player, everyone: Iterable<Player>): Sight => {
  const order = room.orders.get(me.info.id);
  return {
    me: seen(me),
    others: [...everyone].filter(q => q !== me).map(seen),
    flags: room.ctf.flags,
    world: room.world,
    balls: room.balls,
    clouds: room.clouds,
    kit: kitted(room, me),
    squad: room.squads[me.info.team],
    ...(order ? { order } : {}),
  };
};
