import { MAX_NAME, TICK_HZ } from '../constants/core';
import { TACKLE_COOLDOWN } from '../constants/movement';
import type { Bot } from '../bot';
import { KITS, ROLE } from '../kit';
import { BODY, HAIRS_N, TONES_N } from '../types';
import type { Link } from '../tesla/link';
import type { Choice, Conn, Every, PlayerInfo, PlayerState } from '../types';

/** Player.ack before his first input. */
export const NO_ACK = 0xffff;

export interface Player {
  conn: Conn;
  info: PlayerInfo;
  /** A bot's mind: the host plays this player itself (bot.ts). */
  bot?: Bot;
  /** An escort bot: the id of the human it follows (room/escort.ts). */
  escort?: number;
  /** An escort's ticks in a row farther than CATCH_UP from its owner (room/escort.ts catchUp()). */
  lost?: number;
  /**
   * A tactics hero (Room.tactics): false while his squad's bot plays him (the commander looks
   * through the tactics view), and his own inputs are dropped; true (Tab) or unset, his inputs.
   */
  driven?: boolean;
  /** A bot's last seq. */
  seq?: number;
  /** The bot this player watches, told what it is up to (the 'bot' text). */
  watch?: number;
  state: PlayerState;
  /** The order he joined in: the oldest player is the host. */
  since: number;
  /** Inputs the player may still apply: +1 per tick, at most INPUT_BURST. */
  bank: number;
  /** Seq of the last applied input. Starts at 65535, the seq before the client's first (0). */
  ack: number;
  /** The id of the player who tackled this one, while the stumble runs. */
  by: number;
  /** The host tick of the last tackle this player made. */
  tackled: number;
  /** The host tick he was put down at (harm()): his wait counts from it (respawn/). Unset, he has waited. */
  felled?: number;
  /** The host tick a rover last ran him over. */
  run: number;
  /** Ticks of air left in his lungs (water/breath.ts), under 0 once he drowns; the host's alone. Absent: full. */
  air?: number;
  /** Ticks drained by the rail gun's ring since its shock, while `slow` runs. */
  burn?: number;
  /** The Jarl's howl slows him (room/boss/jarl/claws.ts), not the ring: it drains nothing. */
  howled?: boolean;
  /** His rail gun's hold on its target. */
  link?: Link;
  /** Steps he has waited at the end of a saber lock for the other's inputs (duel()). */
  waited?: number;
  /** Ticks in a map's flames without a break (WorldDef.fires). */
  scorch?: number;
  /** The laser rifle's hits on him toward the next hp: every RIFLE_HITS take one. */
  graze?: number;
  /** The balls his katana sent back (deflect()), u8: they name the new ones. */
  parries?: number;
  /** The tick a shot stopped by his shield was last told to all (SHIELD_TELL). */
  stopped?: number;
  /** Half points of damage on him toward the next hp, a ninja's blows' among others (tally()); and who last railed him. */
  halves?: number;
  railer?: Player;
  /** The punches he took toward the next hp (every PUNCH_HITS take one), those toward a stun, and the host tick of the last. */
  bruise?: number;
  blows?: number;
  punched?: number;
  /** At a rover's wheel: his inputs left before its lasers fire again, and the count that names their bolts. */
  gun?: number;
  bolt?: number;
  /** At a bunker's gun (room/gun.ts): his inputs left before its next bolt. */
  mg?: number;
  /** Ticks caught in the landing's barbed wire since he last came up (room/wire.ts). */
  wire?: number;
  /** At a ship's stick: his inputs left before a missile goes again, and the pod it leaves from. */
  pod?: number;
  side?: number;
  /**
   * A survival crawler's leap (survival/crawler/latch.ts): in flight at the player `prey` for
   * `ticks` more, or (`prey` -1) lying stunned after it for `ticks`. Its keys do nothing meanwhile.
   */
  leap?: { prey: number; ticks: number };
  /** The host tick from which a crawler may leap again, and the man it last leapt at. */
  cool?: number;
  mark?: number;
  /** A crawler that latched a man: his body, which rises as its zombie in `ticks` (zombie.ts). */
  grave?: Grave;
}

/**
 * Whether a person's hand plays `p` now: not a bot, nor a tactics hero his squad's bot plays. What a
 * bot sees of it (Seen.byHand) stays on the host.
 */
export const byHand = (p: Pick<Player, 'bot' | 'driven'>): boolean => !p.bot && p.driven !== false;

/** Where a crawler's victim fell and what he looked like: the zombie it rises as (zombie.ts). */
export interface Grave {
  ticks: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  of: number;
  look: Pick<PlayerInfo, 'body' | 'tone' | 'hair' | 'role' | 'color'>;
}

/** Ticks run at most this many times per timer callback, so a stalled host does not spiral. */
export const MAX_CATCH_UP = 20;
/** A new player does not spawn within this many metres of another one. */
export const SPAWN_CLEAR = 2;
/**
 * Ticks into a match before a bot is sent to the orbital station (the user, 2026-11-26: they flew
 * off at the start and left the flag): the flag comes first.
 */
export const SORTIE_AFTER = 150 * TICK_HZ;

/** Ticks before a rover can run the same player over again. */
export const SPLAT_COOLDOWN = TACKLE_COOLDOWN;
/**
 * What the host alone keeps of a vehicle's damage: the bolts on its hull toward the next hp.
 */
export interface Wear {
  graze: number;
  /** The hp its plating has taken off it since its last whole one (Room.plating). */
  dent: number;
}
/** Ticks between two of a bot's views to the players who watch it. */
export const WATCH = 6;
/** The names of the bots, in turn. */
export const BOT_NAMES = ['Ada', 'Bix', 'Cog', 'Dot', 'Echo', 'Flux', 'Gear', 'Hex'];
/**
 * The classes the bots take in turn by their name (the user, 2026-11-16: bots play the ninja and
 * the xeno too). A map that does not offer one gives its default (roleOf()): the moon's
 * ninja is an astronaut.
 */
export const BOT_ROLES = [ROLE.MARINE, ROLE.NINJA, ROLE.XENO, ROLE.HUNTER];

/** The team of capture the flag a newcomer joins: the smaller, red when they are equal. */
export const smallerTeam = (players: readonly Player[]): number => {
  const reds = players.filter(p => p.info.team === 0).length;
  return reds > players.length - reds ? 1 : 0;
};

/**
 * The class of a team's next bot in capture the flag: the BOT_ROLES one its bots have the fewest of,
 * the first in BOT_ROLES on a tie, so four bots a side take one of each (the user, 2026-12-09: the
 * classes taken in turn by name went red, blue, red… and gave red the ninjas and the Hunters, blue
 * the marines and the xenos: one side won every match on Seraphfall, the other on Highline).
 */
export const evenRole = (players: readonly Player[], team: number): number => {
  const mine = players.filter(p => p.bot && p.info.team === team);
  const count = (r: number) => mine.filter(p => p.info.role === r).length;
  return BOT_ROLES.reduce((best, r) => (count(r) < count(best) ? r : best));
};

/** The two seats of a rover, the driver's first. */
export const SEATS = ['driver', 'rider'] as const;

/** An index in [0, n), or undefined. */
export const index = (v: unknown, n: number): number | undefined =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : undefined;

/**
 * What a player picked, only what the game knows: the woman's body (the man's is no field, so an old
 * roster is unchanged), a skin, a haircut of that body and a class (ROLE: the map says which it offers).
 */
export const chosen = (m: Record<string, unknown>): Choice => {
  const body = m.body === BODY.FEMALE ? BODY.FEMALE : undefined;
  const [tone, hair, role] = [
    index(m.tone, TONES_N),
    index(m.hair, HAIRS_N[body ?? 0]),
    index(m.role, KITS.length),
  ];
  return {
    ...(body !== undefined ? { body } : {}),
    ...(tone !== undefined ? { tone } : {}),
    ...(hair !== undefined ? { hair } : {}),
    ...(role !== undefined ? { role } : {}),
  };
};

/** First n characters (code points) of s, trimmed. */
export const cut = (s: string, n: number): string => Array.from(s).slice(0, n).join('').trim();

export const cleanName = (raw: unknown): string =>
  cut(
    (typeof raw === 'string' ? raw : '')
      .replace(/\s+/g, ' ')
      .replace(/\p{Cc}/gu, '')
      .trim(),
    MAX_NAME,
  );

/** name, or name 2, name 3… (base cut to stay within MAX_NAME) when it is taken. */
export const unique = (name: string, taken: string[]): string => {
  let out = name;
  for (let n = 2; taken.includes(out); n++) {
    out = `${cut(name, MAX_NAME - 1 - `${n}`.length)} ${n}`;
  }
  return out;
};

export const setEvery: Every = (cb, ms) => {
  const id = setInterval(cb, ms);
  return () => clearInterval(id);
};

/** A vehicle parked afresh, for the host's own count of its damage. */
export const NEW: Wear = { graze: 0, dent: 0 };
/** A player out of any saber lock. */
export const FREE = { lock: 0, foe: 0, pushes: 0, pressed: false, exec: 0 };
/** Where a rewound copy of a player stood and looked, to put over his live state. */
export const pick = ({ x, y, z, yaw }: PlayerState) => ({ x, y, z, yaw });
/** Where a player stands. */
export const spot = ({ x, y, z }: PlayerState) => ({ x, y, z });
