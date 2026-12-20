// The Dictator's fight in the room (boss/): his bots in and out, where he stands and what he holds in
// each phase, his health taken from his own pool, and his guards lying where they fell. Throne
// (boss/match.ts) keeps the state; this moves the bodies by it. His bot plays him as any other
// within the keys his phase leaves him (bossKeys()); his fight's choices are bot/boss/'s.
import { DOWN_TICKS } from '../constants/guns';
import { lairOf } from '../boss';
import { ATTACKERS, BOSS_ROLE, BUNKER_ROCKETS, DICTATOR, OFF_SEAT, PHASE } from '../boss/data';
import { norm } from '../physics/maths';
import { rankFrom } from '../rank/ladder';
import { KEY } from '../types';
import type { Conn, PlayerState } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

/** The keys he keeps in his bunker: he stays in it, and loads and fires his rockets. */
const BUNKER_KEYS = KEY.FIRE | KEY.SPECIAL;

/** Thrown off his bunker seat (OFF_SEAT), he walks back to it: no jump, dash nor sprint. */
const WALK_KEYS = KEY.FORWARD | KEY.BACK | KEY.LEFT | KEY.RIGHT;

/** Every weapon out of his hands, as at a down: the throne's empty hands. */
const UNARMED: Partial<PlayerState> = {
  ammo: -1,
  mag: 0,
  blade: false,
  wield: false,
  rail: -1,
  cap: 0,
  rifle: -1,
  clip: 0,
  nades: 0,
  flak: -1,
  shells: 0,
  rockets: -1,
  tubes: 0,
  side: -1,
  sideMag: 0,
  reload: 0,
  charge: 0,
};

/**
 * What he holds in each phase, nothing else: no weapon on his throne, the katana alone in the arena
 * (the user's saber), the rocket launcher alone in his bunker. One weapon is the one in hand (gun.ts
 * step()), whatever his bot asks for.
 */
const ARMS: Record<number, Partial<PlayerState>> = {
  [PHASE.THRONE]: UNARMED,
  [PHASE.SABER]: { ...UNARMED, blade: true, wield: true },
  [PHASE.BUNKER]: { ...UNARMED, rockets: BUNKER_ROCKETS },
};

/** One bot in on `side`, its name and picks given; the player it made. */
const recruit = (
  room: Room,
  name: string,
  picked: Record<string, unknown>,
  side: number,
): Player | null | undefined => {
  // What the room sends a bot is of no use: it reads the room itself.
  const conn: Conn = { send: () => undefined };
  room.peers.set(conn, null);
  room.join(conn, name, picked, true, side);
  return room.peers.get(conn);
};

/** Player `p` out of the room, as a bot that leaves. */
const out = (room: Room, p: Player): void => {
  room.peers.delete(p.conn);
  room.ctf.leave(p.info.id);
  room.freed.add(p.info.id);
};

/**
 * The bots in and out for the Dictator's fight (Room.fill() in this mode): red's bots beside the
 * people as survival's allies (Room.allies()), the Dictator, then the guards his wave still owes,
 * within rules.maxPlayers. With nobody in, every bot leaves. A guard takes the lead human's rank.
 */
export const levy = (room: Room): void => {
  const throne = room.ctf.boss;
  if (!throne) {
    return;
  }
  for (;;) {
    const players = room.players();
    const bots = players.filter(p => p.bot);
    const mine = bots.filter(p => p.info.team === ATTACKERS);
    const allies = room.allies(room.size);
    const full = players.length >= room.rules.maxPlayers;
    const lead = players.find(p => !p.bot);
    // A blue bot who is neither the Dictator nor a guard of this wave has no place here.
    const stray = bots.find(
      p =>
        p.info.team === DICTATOR && p.info.id !== throne.boss && !throne.guards.includes(p.info.id),
    );
    if (stray) {
      out(room, stray);
    } else if (!lead) {
      if (!bots.length) {
        return;
      }
      bots.forEach(p => out(room, p));
    } else if (mine.length > allies) {
      out(room, mine.at(-1)!);
    } else if (!full && !bots.some(p => p.info.team === DICTATOR && p.info.id === throne.boss)) {
      const p = recruit(room, 'The Dictator', { role: BOSS_ROLE }, DICTATOR);
      if (!p) {
        return;
      }
      throne.appoint([{ id: p.info.id, team: DICTATOR, bot: true, since: p.since }]);
    } else if (!full && throne.owed) {
      const role = throne.guardRole(throne.guards.length);
      const rank = rankFrom(lead.info.rank ?? 1);
      const p = recruit(room, 'Guard', { role, rank }, DICTATOR);
      if (!p) {
        return;
      }
      throne.enlisted(p.info.id);
    } else if (!full && mine.length < allies) {
      room.enlist(players, ATTACKERS);
    } else {
      return;
    }
  }
};

/** Puts the Dictator where his phase wants him, still, facing its way, with its weapon alone. */
const seat = (room: Room, p: Player, phase: number): void => {
  const lair = lairOf(room.mapName, room.world.def);
  const [x, y, z, yaw] =
    phase === PHASE.THRONE ? lair.throne : phase === PHASE.SABER ? lair.arena : lair.bunker;
  Object.assign(p.state, {
    x: Math.fround(x),
    y: Math.fround(y),
    z: Math.fround(z),
    yaw: Math.fround(norm(yaw)),
    vx: 0,
    vy: 0,
    vz: 0,
    ...ARMS[phase],
  });
  room.ctf.place(p.info.id, p.state);
};

/**
 * One tick of the fight, before the match's (Ctf.tick): his guards lie where they fell, the next
 * wave comes when one is beaten (the beaten one leaves), and the Dictator goes where his phase puts
 * him. Nothing outside this mode, nor once the match is over.
 */
export const reign = (room: Room, players: readonly Player[]): void => {
  const throne = room.ctf.boss;
  if (!throne || room.ctf.over) {
    return;
  }
  const guards = new Set(throne.guards);
  for (const p of players) {
    // A guard down stays down: he never comes back (the user, 2026-12-19).
    if (guards.has(p.info.id) && p.state.down) {
      p.state.down = DOWN_TICKS;
    }
  }
  const up = (id: number) => players.some(p => p.info.id === id && !p.state.down);
  const beaten = throne.march(up);
  if (beaten.length || throne.owed) {
    players.filter(p => beaten.includes(p.info.id)).forEach(p => out(room, p));
    const before = room.players().length;
    room.fill();
    if (beaten.length || room.players().length !== before) {
      room.roster();
    }
  }
  throne.left = throne.guards.filter(up).length;
  const boss = room.players().find(p => p.info.id === throne.boss);
  if (!boss) {
    return;
  }
  if (!throne.seated) {
    seat(room, boss, throne.phase);
    throne.seated = true;
  }
  if (throne.phase === PHASE.BUNKER) {
    // He never runs out of rockets in his bunker.
    boss.state.rockets = BUNKER_ROCKETS;
  }
};

/** The keys the Dictator's bot asked for, as his phase lets him play them. */
export const bossKeys = (room: Room, p: Player, keys: number): number => {
  const throne = room.ctf.boss;
  if (!throne || throne.boss !== p.info.id) {
    return keys;
  }
  // On his throne he watches; in his bunker he stays and fires, and walks back to his seat when
  // thrown off it; in the arena he fights as he likes.
  if (throne.phase !== PHASE.BUNKER) {
    return throne.phase === PHASE.THRONE ? 0 : keys;
  }
  const [x, , z] = lairOf(room.mapName, room.world.def).bunker;
  const off = Math.hypot(p.state.x - x, p.state.z - z) > OFF_SEAT;
  return keys & (off ? BUNKER_KEYS | WALK_KEYS : BUNKER_KEYS);
};

/**
 * Whether player `id` is no target for the bots: the Dictator on his throne, out of the fight
 * (the user, 2026-12-19).
 */
export const aloof = (room: Room, id: number): boolean =>
  room.ctf.boss?.boss === id && room.ctf.boss.phase === PHASE.THRONE;

/**
 * The damage `lost` (after his armour) that player `foe` takes from his health: all of it, but the
 * Dictator's goes to his own pool (Throne.hurt()), his body's health whole until it runs out, then
 * all of it at once. A death that skips health (Infinity: a fall into the void, lava) puts him back
 * where his phase wants him instead.
 */
export const bossBlow = (room: Room, foe: Player, lost: number): number => {
  const throne = room.ctf.boss;
  if (!throne || throne.boss !== foe.info.id) {
    return lost;
  }
  if (!Number.isFinite(lost)) {
    throne.seated = false;
    return 0;
  }
  return throne.hurt(lost) ? Infinity : 0;
};

/** Player `p` was put back at a spawn (EV.RESPAWN): the Dictator goes back where his phase wants him. */
export const reseat = (room: Room, p: Player): void => {
  if (room.ctf.boss?.boss === p.info.id) {
    room.ctf.boss.seated = false;
  }
};
