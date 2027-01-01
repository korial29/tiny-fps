import type { BroodSight } from './caves/types';
import type { Arena } from '../caves/types';
import type { Kit } from '../kit';
import type { Vec3 } from '../nav';
import type { Cloud } from '../ninja/clouds';
import type { Flying } from '../plasma';
import type { Air, Hold, Leg } from '../routes/legs';
import type { Errand } from '../sortie';
import type { FlagState, PlayerState, Rover } from '../types';
import type { World } from '../world';
import type { AssaultSight } from './assault';
import type { HitSight } from './assassination';
import type { BossSight } from './boss';
import type { GuardSight } from './infiltration';
import type { Order } from './order';
import type { ZoneSight } from './zone';
import type { VipSight } from './vip';

/** A player as a bot sees him: the host's own state, no rewind. */
export interface Seen {
  id: number;
  team: number;
  state: PlayerState;
  /** A bot: one the team's roles are handed out to (squad()). */
  bot?: boolean;
  /** Played by a person's hand now (room/shared.ts byHand()): not a bot, nor a tactics hero his squad's bot plays. */
  byHand?: boolean;
  /** A xeno: the landing's guns are not for it (bot/assault/). */
  xeno?: boolean;
  /** A ninja: a bot misses him less (Persona.failNinja). */
  ninja?: boolean;
}

/** What a bot knows each tick. */
export interface Sight {
  me: Seen;
  others: Seen[];
  flags: readonly FlagState[];
  world: World;
  /** The balls in flight, to get out of their way. */
  balls?: readonly Flying[];
  /** The smoke clouds it cannot see through (unseen()). */
  clouds?: readonly Cloud[];
  /** What the room asks of it at the orbital station (sortie.ts). */
  errand?: Errand;
  /** The free rover within its walk, or the one it drives (valet.ts). */
  car?: Rover;
  /**
   * The car it may ride beside a mate (bot/lift/): the one in whose seat 1 it sits, or the nearest
   * ground car within LIFT.NEAR whose wheel a teammate holds, seat 1 free. Never a ship.
   */
  lift?: Rover;
  /** The numbers of its class (kit.ts): the marine's when absent. */
  kit?: Kit;
  /** Its team's roles this tick, worked out once by the room (squad()); else its own reckoning. */
  squad?: Squad;
  /** The health packs there now, not taken. */
  packs?: readonly Vec3[];
  /** The power-ups there now that it would take (a double damage; a super armour for a class with armour). */
  boons?: readonly Vec3[];
  /** The bots that shot to hit each enemy last tick, by the enemy's id (Bot.hunting): TOKENS of them hit, the others miss. */
  hunters?: ReadonlyMap<number, readonly number[]>;
  /** Survival: it hunts the nearest enemy up, wherever he is, and nothing else (room/waves.ts). */
  swarm?: boolean;
  /** Deathmatch: no team and no flag, it arms itself, mends and hunts the nearest enemy (solo.ts). */
  solo?: boolean;
  /** An escort's owner, whom it follows before anything else (follow.ts, room/escort.ts). */
  lead?: Seen;
  /** King of the hill: the zone it goes for and who holds it, instead of the flags (bot/zone/). */
  zone?: ZoneSight;
  /** Assassination: who the officer is, whom its team guards or hunts (bot/assassination/). */
  hit?: HitSight;
  /** Escort: who the VIP is, whether he is escorted, the extraction and his route (bot/vip/). */
  vip?: VipSight;
  /** The landing: its places, who attacks, the bunkers, their guns and the shell announced (bot/assault/). */
  assault?: AssaultSight;
  /** The Dictator's fight: its phase, who he is, his places and the map's spots (bot/boss/). */
  boss?: BossSight;
  /** A commander's order (bot/order.ts, the tactics page): its goal instead of the flags'. Absent, none. */
  order?: Order;
  /** One of the caves' brood: whether it may go up a wall now, and come down on him off a ceiling or a wall (bot/caves/). Absent, none. */
  brood?: BroodSight;
  /** The chief of the caves' guards (bot/halberd/chief.ts): whether he hangs back, where his `order` has him, or fights. Absent, none. */
  chief?: { held: boolean };
  /** The ground a guard does not leave as he fights (Ambush.arena). Absent, none. */
  arena?: Arena;
  /** A guard who has not joined the fight: he keeps his place, his face to his foe (room/caves/guards.ts). */
  stands?: boolean;
  /** An infiltration's guard: where he goes, how, and where he looks (bot/infiltration/). Absent, none. */
  guard?: GuardSight;
}

export type Intent = { keys: number; yaw: number; pitch: number };

/** What a bot is up to, sent to a player who watches it (the room's 'bot' text). */
export interface BotView {
  id: number;
  /** Why it goes where it goes: 'take flag', 'chase carrier', 'gun rack'… */
  why: string;
  /** Its way: the entry, the nodes it goes through, then its goal; `next` is the point it goes to now. */
  path: Vec3[];
  next: number;
  /** What it does on the way: 'to entry', a leg's kind ('go', 'leap', 'slide'), 'walk', 'to goal', 'no way'. */
  doing: string;
  /** The enemy it fights, -1 for none. */
  foe: number;
  /** The KEY bits it last pressed. */
  keys: number;
}

/**
 * A bot's character, after UT2004's (Accuracy, ReactionTime, Jumpiness, StrafingAbility): drawn
 * from its id, the same on every host, and scaled by the room's skill.
 */
export interface Persona {
  /** Radians its aim starts off a new target. */
  miss: number;
  /** Ticks a new target must be in sight before its first shot. */
  react: number;
  /** The most its aim turns in a tick. */
  turn: number;
  /** Its chance a tick, while it fights, of a jump; a dash aside is one in DASHY of them. */
  jumpy: number;
  /** The fewest ticks it strafes one way before it may turn back. */
  strafe: number;
  /** Its chance of dashing out of the way of a ball coming at it. */
  duck: number;
  /** Shots it fires past a new target before it shoots to hit. */
  warn: number;
  /** Radians its aim wanders about the target, about. */
  shake: number;
  /** Ticks between two of its clicks in a saber lock, on average. */
  clicks: number;
  /** The share of a target's flight time it leads him by. */
  lead: number;
  /** The share of a target's change of speed it catches up with a tick. */
  track: number;
  /** The share of the cars within its walk that it takes on a long way (valet.ts). */
  ride: number;
  /** The share of the shots it means to hit that it sends past (FAIL_NOVICE to FAIL_GODLIKE by skill). */
  fail: number;
  /** The same against a ninja (FAIL_NINJA by skill). */
  failNinja: number;
  /** Its chance, every GUARD_EVERY ticks at blade's length, of holding the katana's guard up, and of parrying a cut it sees start. */
  guard: number;
  parry: number;
  /** The share of its shots it aims at the head (HEAD_NOVICE to HEAD_GODLIKE by skill). */
  head: number;
}

/**
 * What a bot of a team does, handed out by squad(), in king of the hill by zoneSquad(), in
 * assassination by hitSquad(), in escort by vipSquad(), in the landing by landSquad().
 */
export type Role =
  | 'chase'
  | 'return'
  | 'escort'
  | 'help'
  | 'guard'
  | 'attack'
  | 'hold'
  | 'cover'
  | 'officer'
  | 'bodyguard'
  | 'intercept'
  | 'hunt'
  | 'engage'
  | 'scout'
  | 'harass'
  | 'ambush'
  | 'gunner';
/**
 * A team's roles by bot id, and the teammate the 'help' goes to; in the landing, each bot's place
 * (landSquad()): the bunker it mans or holds (-1: the summit), or the gully it climbs.
 */
export type Squad = { roles: Map<number, Role>; trouble?: Seen; posts?: Map<number, number> };

/** A step of the pilot: its keys and yaw, whether it may look away to shoot, and whether its yaw is to the letter. */
export interface Move {
  keys: number;
  yaw: number;
  free: boolean;
  exact: boolean;
}

/** The run of one leg, as test/routes.ts flies it: a leap's steps in the air (routes/legs.ts), and a hang's. */
export interface Flight extends Air {
  leg: Leg;
  /** Where a slide's run-in ended. */
  x0?: number;
  z0?: number;
  /** A hang, once the body is at its edge. */
  hold?: Hold;
  /** A climb: the highest it has been, and the ticks since it last rose. */
  high?: number;
  still?: number;
}
