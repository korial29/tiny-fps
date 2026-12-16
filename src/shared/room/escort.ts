// The officers' escorts in and out of the room (the user, 2026-12-16; escort/). The bots fill()
// brings fill the places the escorts leave: an escort is owed to each human of ESCORT_RANK or more
// while the rules allow (escortsOn(): the conquest's matches), comes when its owner is here, goes when he goes or loses the
// rank (checked at each fill() and each match's start), and never leaves to make room for anyone.
import { escortName, owed } from '../escort';
import { TICK_HZ } from '../constants/core';
import { CATCH_UP, CATCH_UP_AFTER, ESCORT_LEVEL } from '../escort/data';
import { flank, sees, slotOf } from '../escort/slot';
import { ROLE } from '../kit';
import type { Conn, PlayerState } from '../types';
import type { Player } from './shared';
import type { Room } from '../room';

/** The humans here owed an escort. */
export const owners = (room: Room, players: Player[] = room.players()): Player[] =>
  players.filter(p => owed(room.rules, p.info));

/** Whether the player is an escort. */
export const isEscort = (p: Player): boolean => p.escort !== undefined;

/** The escorts whose owner has gone, or is no longer owed one, leave the room. */
export const dismiss = (room: Room): void => {
  const players = room.players();
  const kept = new Set(owners(room, players).map(p => p.info.id));
  for (const p of players) {
    if (p.escort !== undefined && !kept.has(p.escort)) {
      room.peers.delete(p.conn);
      room.ctf.leave(p.info.id);
      room.freed.add(p.info.id);
    }
  }
};

/** The first owner here whose escort has not come yet. */
export const unescorted = (room: Room, players: Player[]): Player | undefined => {
  const met = new Set(players.flatMap(p => (p.escort !== undefined ? [p.escort] : [])));
  return owners(room, players).find(p => !met.has(p.info.id));
};

/** The escort of `owner` comes in: a rank-1 marine of his team, named after him. */
export const enlistEscort = (room: Room, owner: Player): void => {
  // What the room sends a bot is of no use: it reads the room itself.
  const conn: Conn = { send: () => undefined };
  room.peers.set(conn, null);
  room.join(
    conn,
    escortName(owner.info.name),
    { role: ROLE.MARINE, rank: ESCORT_LEVEL },
    true,
    owner.info.team,
    owner,
  );
};

/**
 * Where an escort comes in or back beside its owner: his slot (escort/slot.ts), facing his way, when
 * he is up on a floor that has one; else nothing, and it keeps the spawn it was given.
 */
export const besideOwner = (
  room: Room,
  owner: Player | undefined,
  side: number,
): Pick<PlayerState, 'x' | 'y' | 'z' | 'yaw'> | undefined => {
  const o = owner?.state;
  const slot = o && !o.down && o.ground ? slotOf(room.world, o, side) : undefined;
  return (
    slot && {
      x: Math.fround(slot[0]),
      y: Math.fround(slot[1]),
      z: Math.fround(slot[2]),
      yaw: o!.yaw,
    }
  );
};

/** An escort back on its feet after its time down comes in beside its owner, when it can. */
export const rejoin = (room: Room, p: Player): void => {
  const owner = room.players().find(q => q.info.id === p.escort);
  Object.assign(p.state, besideOwner(room, owner, flank(p.info.id)));
};

/**
 * An escort left far behind (escort/data.ts CATCH_UP) for CATCH_UP_AFTER seconds, where its owner
 * cannot see it, comes back beside him, at a spot he cannot see either. Both up; nothing else moves.
 */
export const catchUp = (room: Room, p: Player): void => {
  const owner = room.players().find(q => q.info.id === p.escort);
  const [o, e] = [owner?.state, p.state];
  const far = !!o && !o.down && !e.down && Math.hypot(o.x - e.x, o.z - e.z) > CATCH_UP;
  p.lost = far ? (p.lost ?? 0) + 1 : 0;
  if (!far || p.lost < CATCH_UP_AFTER * TICK_HZ || sees(room.world, o!, [e.x, e.y, e.z])) {
    return;
  }
  const spot = besideOwner(room, owner, flank(p.info.id));
  if (spot && !sees(room.world, o!, [spot.x, spot.y, spot.z])) {
    Object.assign(e, spot, { vx: 0, vy: 0, vz: 0 });
    p.lost = 0;
  }
};
