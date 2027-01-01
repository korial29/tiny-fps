// The uprising in the room (Rules.uprising, uprising/, docs/UPRISING.md): the rebels in and at their posts,
// what they see and hear each tick, what each one's bot is shown, and who of the dead comes back, and where.
import { ATTACKERS, DEFENDERS } from '../assassination/data';
import type { Seen, Sight, Squad } from '../bot';
import { ordersOf } from '../bot/uprising';
import type { Strike } from '../gun/strike';
import { ROLE } from '../kit';
import { LYING } from '../gun/lying';
import { norm } from '../physics';
import type { Conn } from '../types';
import { LANDING_HEARD, LEADER_RANKS, REBELS, SHOT_HEARD, SPRINT_HEARD } from '../uprising/data';
import type { Rebel } from '../uprising/match';
import type { Spawn } from '../world';
import type { Room } from '../room';
import { upOf } from './garrison';
import { loudness } from './infiltration';
import { BOT_ROLES } from './shared';
import type { Player } from './shared';

const NOBODY_SENT: Squad = { roles: new Map() };

/** Puts rebel `p` at `at`. */
const put = (room: Room, p: Player, at: Spawn): void => {
  const [x, y, z] = at.map(Math.fround);
  Object.assign(p.state, { x, y, z, yaw: norm(at[3]) });
  room.ctf.place(p.info.id, p.state);
};

/** The rebels' quarters by the order they came in, and those new to theirs at their posts. */
export const rouse = (room: Room): void => {
  const { revolt } = room.ctf;
  if (!revolt) {
    return;
  }
  const blue = room
    .players()
    .filter(p => p.info.team === DEFENDERS)
    .sort((a, b) => a.since - b.since);
  const known = new Set(revolt.rebels.keys());
  if (revolt.staff(blue.map(p => p.info.id))) {
    for (const p of blue) {
      if (!known.has(p.info.id)) {
        put(room, p, revolt.homeOf(revolt.rebels.get(p.info.id)!, room.world));
      }
    }
  }
};

/**
 * The bots in and out (Room.fill() in this mode): the leader, then the rebels, of Rules.botRoles' classes in
 * turn and Rules.botRankSpread's ranks, with the player in; none without.
 */
export const insurge = (room: Room): void => {
  for (;;) {
    const players = room.players();
    const lead = players.find(p => !p.bot);
    const bots = players.filter(p => p.bot);
    const out = lead ? undefined : bots.at(-1);
    if (out) {
      room.peers.delete(out.conn);
      room.ctf.leave(out.info.id);
      room.freed.add(out.info.id);
      continue;
    }
    const n = bots.length;
    if (!lead || n >= REBELS || players.length >= room.rules.maxPlayers) {
      break;
    }
    const role = room.fixedRole(players, undefined, false, n) ?? BOT_ROLES[n % BOT_ROLES.length];
    const rank =
      n || !room.rules.ranked
        ? room.spreadRank(players, undefined, false)
        : (lead.info.rank ?? 1) + LEADER_RANKS;
    // What the room sends a bot is of no use: it reads the room itself.
    const conn: Conn = { send: () => undefined };
    room.peers.set(conn, null);
    room.join(
      conn,
      n ? 'Rebel' : 'Leader',
      rank === undefined ? { role } : { role, rank },
      true,
      DEFENDERS,
    );
  }
  rouse(room);
};

/** One tick of what the rebels see, before their bots choose. */
export const watch = (room: Room, players: readonly Player[]): void => {
  const { revolt } = room.ctf;
  if (revolt && !room.ctf.over) {
    const man = players.find(p => p.info.team === ATTACKERS);
    revolt.tick(room, upOf(players), man && !man.state.down ? man.state : undefined);
  }
};

/** What the player's step made heard: a gun, a sprint, a hard landing. */
export const stir = (room: Room, p: Player, struck: Strike, lying: boolean): void => {
  const { revolt } = room.ctf;
  if (!revolt || p.bot || lying || p.state.down || room.ctf.over) {
    return;
  }
  const reach = loudness(p.state, room.kit(p), struck, {
    shot: SHOT_HEARD,
    landing: LANDING_HEARD,
    sprint: SPRINT_HEARD,
  });
  if (reach) {
    revolt.noise(upOf(room.players()), [p.state.x, p.state.y, p.state.z], reach);
  }
};

/** A rebel hit by the player and still up knows where it came from. */
export const stung = (room: Room, foe: Player, by: Player | undefined): void => {
  const r = room.ctf.revolt?.rebels.get(foe.info.id);
  if (r && by && by.info.team !== foe.info.team) {
    room.ctf.revolt!.tell(r, [by.state.x, by.state.y, by.state.z]);
  }
};

/** Where the dead `p` comes back at this tick, if he does. */
const wayBack = (room: Room, p: Player, r: Rebel): Spawn | undefined => {
  const all = room.players();
  return room.ctf.revolt!.backAt(
    r,
    room.ticks - (p.felled ?? -Infinity),
    room.world,
    all.find(q => q.info.team === ATTACKERS)?.state,
    all.filter(q => q !== p && !q.state.down).map(q => q.state),
  );
};

/** Whether `p` is a dead rebel whose fall is over and who does not come back yet, or ever: nothing steps him meanwhile. */
export const laidOut = (room: Room, p: Player): boolean => {
  const r = p.bot && room.ctf.revolt?.rebels.get(p.info.id);
  return !!r && p.state.down === 1 && !wayBack(room, p, r);
};

/**
 * Rebel `p` was put back at a spawn of his team's by his step: at one of his quarter instead, for its next post.
 * One who fell under the kill floor with nowhere to come back to now is dead as any other.
 */
export const rejoinRevolt = (room: Room, p: Player): void => {
  const { revolt } = room.ctf;
  const r = revolt?.rebels.get(p.info.id);
  if (!revolt || !r) {
    return;
  }
  const at = wayBack(room, p, r);
  put(room, p, at ?? revolt.homeOf(r, room.world));
  if (!at) {
    Object.assign(p.state, LYING, { down: 1, fell: 0 });
    return;
  }
  revolt.relieve(r, new Set(upOf(room.players()).map(b => b.id)));
};

/**
 * What a rebel's bot reads in place of the room's sight: his orders, and the player only while he has him
 * before his eyes. Nothing in the other modes.
 */
export const rebelSight = (room: Room, p: Player, others: readonly Seen[]): Partial<Sight> => {
  const { revolt } = room.ctf;
  const r = revolt?.rebels.get(p.info.id);
  if (!revolt || !r) {
    return {};
  }
  const me: [number, number, number] = [p.state.x, p.state.y, p.state.z];
  // He fights the player on his ground, or from it: off it after him, he lets him go.
  const fights =
    r.sees &&
    !!r.place &&
    (revolt.holds(r, r.place, room.world) || revolt.holds(r, me, room.world));
  return {
    guard: ordersOf(
      revolt,
      r,
      p.state,
      room.world,
      p.info.role === ROLE.MARINE && p.state.ammo >= 0,
    ),
    others: others.filter(o => o.id !== r.id && (fights || o.team === p.info.team)),
    squad: NOBODY_SENT,
    hit: undefined,
    packs: [],
    boons: [],
    errand: undefined,
    car: undefined,
    lift: undefined,
  };
};
