// Escort's VIP in the room (vip/): chosen at a match's start among red's bots, kept until it ends,
// chosen again when he leaves. His health at most is his VIP kit's (Room.kit()); the roster names
// him and the extraction to everyone. He never fights and, unescorted on the ground, stops and
// crouches whatever his bot asks (vipKeys()); downed, he comes back on his route (settle()).
import { KEY } from '../types';
import { vipKit } from '../vip';
import type { Room } from '../room';
import type { Player } from './shared';

/** What the VIP may never do: shoot, strike, reload, board a vehicle. */
const FIGHT = KEY.FIRE | KEY.SPECIAL | KEY.RELOAD | KEY.USE;

/** Puts the VIP back at his route's last corner he got past, on his feet where he stood. */
const place = (room: Room, p: Player): void => {
  const at = room.ctf.vip?.spot();
  if (at) {
    Object.assign(p.state, {
      x: Math.fround(at[0]),
      y: Math.fround(at[1]),
      z: Math.fround(at[2]),
      vx: 0,
      vy: 0,
      vz: 0,
    });
    room.ctf.place(p.info.id, p.state);
  }
};

/**
 * Keeps or chooses the VIP among `players`, once a tick; a new one comes in at his VIP's health
 * and, once the route is under way, on it where the last one got to.
 */
export const appointVip = (room: Room, players: readonly Player[]): void => {
  const vip = room.ctf.vip;
  if (
    !vip ||
    !vip.appoint(
      players.map(p => ({ id: p.info.id, team: p.info.team, bot: !!p.bot, since: p.since })),
    )
  ) {
    return;
  }
  const p = players.find(q => q.info.id === vip.vip);
  if (p && !p.state.down) {
    p.state.hp = vipKit(room.fierce(p)).hp;
    if (vip.best > 0) {
      place(room, p);
    }
  }
  room.roster();
};

/** The keys the VIP's bot asked for, as he may play them: no fight, and unescorted on the ground a crouch alone. */
export const vipKeys = (room: Room, p: Player, keys: number): number => {
  const vip = room.ctf.vip;
  if (!vip || vip.vip !== p.info.id) {
    return keys;
  }
  return !vip.escorted && p.state.ground ? KEY.CROUCH : keys & ~FIGHT;
};

/** Player `p` was put back at a spawn (EV.RESPAWN): the VIP comes back on his route instead. */
export const settle = (room: Room, p: Player): void => {
  if (room.ctf.vip?.vip === p.info.id && !room.ctf.over) {
    place(room, p);
  }
};
