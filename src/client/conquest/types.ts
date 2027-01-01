import type { GameMode } from '../../shared/mode';

/** Why a territory changed hands. */
export type Cause = 'attack' | 'defence' | 'expand' | 'clash' | 'raid' | 'uprising' | 'surrender';

/** One change of owner, for the map to replay: `from` and `to` are factions or NEUTRAL. */
export interface Change {
  territory: string;
  from: number;
  to: number;
  cause: Cause;
}

/**
 * What a conquest match plays: a room's mode, or 'offensive', the tactics layer (demo/rts/, the
 * user, 2026-12-20): squads under the player's orders and his hero among them. Conquest's alone,
 * not a room's mode (shared/mode.ts): the tactics match runs its own room, which plays 'ctf'.
 * 'uprising' is the insurgent city (docs/UPRISING.md; the user, 2027-01-01), conquest's alone too: its
 * room plays 'assassination' with its own rules (uprising.ts), which here names the night infiltration.
 */
export type Mission = GameMode | 'offensive' | 'uprising';

/** A match waiting to be played: the player's attack or a defence against an enemy event. */
export interface Pending {
  territory: string;
  kind: 'attack' | 'counter' | 'raid' | 'uprising';
  mode: Mission;
  /** The rival faction played against (an attack on its territory, a counter-attack); absent for mercenaries, raiders and rebels. */
  enemy?: number;
}

/** 'pick': choose among `offered`; 'fight': play `pending`; 'over': capital lost; 'done': all 12 held. */
export type Phase = 'pick' | 'fight' | 'over' | 'done';

/** The bot that comes back for the player (Rules.nemesis): his roster name, class (ROLE) and rank. */
export interface Nemesis {
  name: string;
  role: number;
  rank: number;
}

/**
 * The Dictator's fight in his palace, once every territory is held (palace.ts; the user,
 * 2026-12-19): the fights started and whether he is beaten. A defeat costs nothing but a try.
 */
export interface Palace {
  /** Fights started, a page reloaded or quit mid-fight included: 1 or more is a retry. */
  tries: number;
  /** The Dictator beaten: the conquest is complete. */
  won: boolean;
  /** The best stars won against him, a bit each (stars.ts); absent before any. */
  stars?: number;
}

/** The whole conquest: plain data, saved as it is (store.ts). */
export interface Conquest {
  /** The player's faction, one of FACTIONS. */
  role: number;
  /** The bots' level, Rules.botSkill, for the whole conquest. */
  skill: number;
  /** The seed it began with, kept for the record. */
  seed: number;
  /** The random generator's state: saved, so a reload does not reroll. */
  rng: number;
  /** The index of the current turn, from 0. */
  turn: number;
  phase: Phase;
  /** Territories the player may attack this turn (phase 'pick'). */
  offered: string[];
  pending?: Pending;
  /** The event the enemies prepare for this turn's enemy phase, shown on the map; absent in older saves or when none is possible. */
  forecast?: Pending;
  /** The matches won in a row, attacks and defences (data.ts STREAK_XP); a defeat resets it. Absent in older saves: 0. */
  streak: number;
  /** The streak the last defeat ended (0 after a win or a defeat with no streak), for the advisor. */
  broke?: number;
  /** The mode of the last match played, so the next draw differs when its pool allows (data.ts POOLS); absent in older saves. */
  lastMode?: Mission;
  /** The foe that downed the player most in his last defeat, back for the next match whose bots can include his class (nemesis.ts); absent in older saves. */
  nemesis?: Nemesis;
  /** The faction holding each territory id, or NEUTRAL. */
  owners: Record<string, number>;
  /** The turn the player took each territory he took (by attack); dropped when he loses it. */
  taken: Record<string, number>;
  /** The look (WorldDef.look) of the last generated map played in each region, so the next one differs; absent in older saves. */
  looks?: Record<string, string>;
  /** The best stars won in each territory fought, a bit each (stars.ts); absent in older saves. */
  stars?: Record<string, number>;
  /** The palace's fight, in phase 'done' once the first starts; absent before it and in older saves. */
  palace?: Palace;
  /** Still in the caves he is exiled to: they are to be won before the map (docs/CAVES.md, 2026-12-28); absent once they are, and in older saves. The key is the jails', the level's first design: a conquest left there goes on in the caves. */
  jailed?: true;
  /** The changes of owner of each turn, in order; log[turn] is the current one. */
  log: Change[][];
}
