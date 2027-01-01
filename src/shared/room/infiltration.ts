// The infiltration in the room (Rules.infiltration, infiltration/, docs/INFILTRATION.md): the garrison
// in and at its places, its senses each tick, what the player does aloud, and what each guard's bot is
// shown. The guards know the player by Sneak (infiltration/match.ts) alone: watchSight() is where the
// room keeps him from their bots.
import { ATTACKERS, DEFENDERS } from '../assassination/data';
import { flanksOf, orderOf, startOf } from '../bot/infiltration';
import type { Seen, Sight, Squad } from '../bot';
import { NADE, RAIL_RANGE } from '../constants/guns';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import {
  SENTRY_ARMS,
  BLAST_HEARD,
  BODYGUARDS,
  GARRISON,
  LANDING_HARD,
  LANDING_HEARD,
  SHOT_HEARD,
  SPRINT_HEARD,
} from '../infiltration/data';
import { sprints } from '../infiltration/senses';
import { takenAt } from '../infiltration/silent';
import type { Kit } from '../kit';
import { eyeHeight, norm } from '../physics';
import type { Flying } from '../plasma';
import { ROCKET } from '../rocket/constants';
import { EV } from '../types';
import type { Conn, PlayerState } from '../types';
import { arm, classOf } from '../rank';
import { ray } from '../world';
import type { Room } from '../room';
import { BOT_ROLES } from './shared';
import { bodyOf, upOf } from './garrison';
import type { Player } from './shared';
import { burstOn, pierced } from './weak';

/** The strikes the guards hear: every gun's. The blades, the claws, the Hunter's disc and what the ninja throws or looses are quiet. */
const LOUD: ReadonlySet<Strike> = new Set([
  STRIKE.SHOT,
  STRIKE.RAIL,
  STRIKE.LASER,
  STRIKE.NADE,
  STRIKE.RING,
  STRIKE.FLAK,
  STRIKE.BUCK,
  STRIKE.ROCKETS,
  STRIKE.BOUNCERS,
  STRIKE.PULSE,
]);

const NOBODY_SENT: Squad = { roles: new Map() };

/** Puts guard `p` where he starts, a sentry with a weapon that shoots from there. */
const post = (room: Room, p: Player): void => {
  const { sneak } = room.ctf;
  const g = sneak?.guards.get(p.info.id);
  if (!sneak || !g) {
    return;
  }
  const { at, yaw } = startOf(sneak, g);
  const [x, y, z] = at.map(Math.fround);
  Object.assign(p.state, { x, y, z, yaw: norm(yaw) });
  if (g.role === 'sentry') {
    const kit = room.kit(p);
    arm(p.state, kit, SENTRY_ARMS[classOf(kit)] ?? []);
  }
  [g.step, g.stop, g.facing] = [0, 0, yaw];
  room.ctf.place(p.info.id, p.state);
};

/** The garrison's roles by the order it came in, and those new to theirs at their places. */
export const station = (room: Room): void => {
  const { sneak } = room.ctf;
  if (!sneak) {
    return;
  }
  const blue = room
    .players()
    .filter(p => p.info.team === DEFENDERS)
    .sort((a, b) => a.since - b.since);
  const known = new Set(sneak.guards.keys());
  if (sneak.staff(blue.map(p => p.info.id))) {
    const { post: at } = sneak.draw;
    sneak.flanks = {
      post: flanksOf(room.world, [at[0], at[1], at[2]], at[3]),
      shelter: flanksOf(room.world, sneak.fort.shelter, 0),
    };
    blue.filter(p => !known.has(p.info.id)).forEach(p => post(room, p));
  }
};

/**
 * The bots in and out (Room.fill() in this mode): the officer, his bodyguards, then the guards, of the
 * holder's classes (Rules.botRoles) and ranks (Rules.botRankSpread), with the player in; none without.
 */
export const garrison = (room: Room): void => {
  const lead = room.players().some(p => !p.bot);
  for (;;) {
    const players = room.players();
    const bots = players.filter(p => p.bot);
    const out = lead ? undefined : bots.at(-1);
    if (out) {
      room.peers.delete(out.conn);
      room.ctf.leave(out.info.id);
      room.freed.add(out.info.id);
      continue;
    }
    const n = bots.length;
    if (!lead || n >= GARRISON || players.length >= room.rules.maxPlayers) {
      break;
    }
    const role = room.fixedRole(players, undefined, false, n) ?? BOT_ROLES[n % BOT_ROLES.length];
    const rank = room.spreadRank(players, undefined, false);
    const name = n === 0 ? 'Officer' : n <= BODYGUARDS ? 'Bodyguard' : 'Guard';
    // What the room sends a bot is of no use: it reads the room itself.
    const conn: Conn = { send: () => undefined };
    room.peers.set(conn, null);
    room.join(conn, name, rank === undefined ? { role } : { role, rank }, true, DEFENDERS);
  }
  station(room);
};

/** One tick of the garrison's senses, before its bots choose; the blasts of the last tick first. */
export const sense = (room: Room, players: readonly Player[]): void => {
  const { sneak } = room.ctf;
  if (!sneak || room.ctf.over) {
    return;
  }
  const man = players.find(p => p.info.team === ATTACKERS);
  const up = upOf(players);
  for (const b of room.balls) {
    if (b.burst && b.by === man?.info.id && !b.smoke && (b.power === NADE || b.power === ROCKET)) {
      sneak.noise(up, [b.x, b.y, b.z], BLAST_HEARD);
    }
  }
  const down = players.filter(p => p.info.team === DEFENDERS && p.state.down).map(bodyOf);
  sneak.tick(
    room,
    up,
    down,
    man && !man.state.down ? bodyOf(man) : undefined,
    man ? room.kit(man) : { run: 0 },
  );
};

/** Where each of the player's shots was a tick ago. */
const flown = new WeakMap<Flying, [number, number, number]>();
const eyeOf = (p: PlayerState): [number, number, number] => [p.x, p.y + eyeHeight(p), p.z];

/** After the tick's flights: the searchlights and the weak spots the player's shots met are out and open, smoke bombs aside. */
export const douse = (room: Room, players: readonly Player[]): void => {
  const { sneak } = room.ctf;
  if (!sneak) {
    return;
  }
  const man = players.find(p => p.info.team === ATTACKERS);
  for (const b of room.balls) {
    if (man && b.team === ATTACKERS && !b.smoke) {
      const to: [number, number, number] = [b.x, b.y, b.z];
      // One just fired left from his eyes.
      sneak.shot(flown.get(b) ?? eyeOf(man.state), to);
      flown.set(b, to);
      burstOn(room, b);
    }
  }
};

/** The rail gun's bolt and the Hunter's shoulder cannon strike down the look at once: no flight to follow. What stands at its end is hit once the bolt is spent. */
export const bolt = (room: Room, p: Player): void => {
  const { sneak } = room.ctf;
  if (!sneak || p.bot) {
    return;
  }
  const s = p.state;
  const eye = eyeOf(s);
  const cp = Math.cos(s.pitch);
  const d: [number, number, number] = [
    -Math.sin(s.yaw) * cp,
    Math.sin(s.pitch),
    -Math.cos(s.yaw) * cp,
  ];
  const l = ray(room.world, eye, d, RAIL_RANGE);
  const end: [number, number, number] = [eye[0] + d[0] * l, eye[1] + d[1] * l, eye[2] + d[2] * l];
  sneak.shot(eye, end);
  pierced(room, end);
};

/** Metres what the player `s` of class `kit` has just done is heard from, 0 for nothing: a gun, a sprint, a hard landing. */
export const loudness = (
  s: PlayerState,
  kit: Pick<Kit, 'run' | 'ninja'>,
  struck: Strike,
  heard: { shot: number; landing: number; sprint: number },
): number => {
  const landed = !!(s.ev & EV.LAND) && !(s.ev & EV.ROLL) && s.fall >= LANDING_HARD;
  return Math.max(
    LOUD.has(struck) && !kit.ninja ? heard.shot : 0,
    landed ? heard.landing : 0,
    sprints(s, kit.run) ? heard.sprint : 0,
  );
};

/** What the player's step made heard: a gun, a sprint, a hard landing. */
export const clatter = (room: Room, p: Player, struck: Strike, lying: boolean): void => {
  const { sneak } = room.ctf;
  if (!sneak || p.bot || lying || p.state.down || room.ctf.over) {
    return;
  }
  const s = p.state;
  const reach = loudness(s, room.kit(p), struck, {
    shot: SHOT_HEARD,
    landing: LANDING_HEARD,
    sprint: SPRINT_HEARD,
  });
  if (reach) {
    sneak.noise(upOf(room.players()), [s.x, s.y, s.z], reach);
  }
};

/** A guard hit by the player and still up. */
export const wince = (room: Room, foe: Player, by: Player | undefined): void => {
  if (room.ctf.sneak && by && by.info.team !== foe.info.team) {
    room.ctf.sneak.hit(bodyOf(foe), upOf(room.players()), by.state);
  }
};

/** Whether `p` is a dead guard whose fall is over: nothing steps him any more, so he never comes back. */
export const fallen = (room: Room, p: Player): boolean =>
  !!room.ctf.sneak && !!p.bot && p.state.down === 1;

/** A guard who fell under the kill floor and was put back at a spawn: at his own place instead. */
export const repost = (room: Room, p: Player): void => {
  if (room.ctf.sneak && p.bot) {
    post(room, p);
  }
};

/** The health the glory kill weighs `foe` at for `me` (infiltration/silent.ts): his own in every other mode. */
export const weigh = (room: Room, me: PlayerState, foe: PlayerState): number | undefined => {
  const g = room.ctf.sneak?.guards.get(foe.id);
  return g ? takenAt(me, foe, g.role === 'officer', g.alert || g.sees) : foe.hp;
};

/**
 * What a guard's bot reads in place of the room's sight: his orders, and the player only while he has
 * him before his eyes and knows him for a foe. Nothing in the other modes.
 */
export const watchSight = (room: Room, p: Player, others: readonly Seen[]): Partial<Sight> => {
  const { sneak } = room.ctf;
  const g = sneak?.guards.get(p.info.id);
  if (!sneak || !g) {
    return {};
  }
  const knows = sneak.knows(g.id);
  return {
    guard: orderOf(sneak, g, p.state, room.world),
    others: others.filter(o => o.id !== g.id && (knows || o.team === p.info.team)),
    balls: knows ? room.balls : [],
    squad: NOBODY_SENT,
    hit: undefined,
    packs: [],
    boons: [],
    errand: undefined,
    car: undefined,
    lift: undefined,
  };
};
