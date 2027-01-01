// The bosses (mode 'boss', Rules.boss): who each is, his phases, his clock, his map and red's number.
// What they share (bars, posture, stun, execution, rise) is match.ts's; what differs is here, in data.ts
// (bars) and in each one's own acts (room/boss/).
import { TICK_HZ } from '../constants/core';
import { ROLE } from '../kit';
import { ACT, BOSS_MAP, BOSS_ROLE, BOSS_TIME, PHASE, WAVES } from './data';
import { BOSS_NAMES } from './names';
import { GUARDS, INTRO } from './wave';

export const BOSS_KINDS = ['dictator', 'jarl', 'dreadnought', 'kazehime'] as const;
export type BossKind = (typeof BOSS_KINDS)[number];

/** Who a boss is. */
export interface Boss {
  /** His name in the roster. */
  name: string;
  /** His class (ROLE). */
  role: number;
  /** His phases (PHASE) in order: the last one's execution is his death. */
  phases: readonly number[];
  /** Whether `act` (ACT) is one of his: the wire turns down any other. */
  plays: (act: number) => boolean;
  /** Seconds the fight lasts (Rules.timeLimit): at the end he wins. */
  time: number;
  /** The map played unless the rules name another (Rules.map). */
  map: string;
  /** Ticks the room watches him dead before the match ends (the end screen covers him). */
  farewell: number;
  /** Red's players at most, the people among them: bots fill up to it. */
  reds: number;
  /** The guards he sends, a count a wave: the Dictator's while he is on his throne, the others' before they fight (wave.ts). */
  waves: readonly number[];
  /** Ticks of the cinematic his fight starts on, if any. */
  intro?: number;
}

/** What the capitals' bosses share with the Dictator, and their acts before they fight. */
const SHARED = [
  ...[ACT.FIGHT, ACT.REST, ACT.KNEEL, ACT.BROKEN, ACT.RISE],
  ...[ACT.ORDER, ACT.WATCH],
];

/** The Jarl's acts: his own, from ROAR to HOWL, his cinematic, and those he shares. */
const JARL_ACTS: ReadonlySet<number> = new Set([
  ...[...SHARED, ACT.INTRO],
  ...Object.values(ACT).filter(a => a >= ACT.ROAR && a <= ACT.HOWL),
]);

/** The Dreadnought's acts: its own, from WAKE to BEAM, and those it shares. */
const DREAD_ACTS: ReadonlySet<number> = new Set([
  ...SHARED,
  ...Object.values(ACT).filter(a => a >= ACT.WAKE && a <= ACT.BEAM),
]);

/** Kazehime's acts: her own, from SUMMON to SPENT, and those she shares. */
const KAZE_ACTS: ReadonlySet<number> = new Set([
  ...SHARED,
  ...Object.values(ACT).filter(a => a >= ACT.SUMMON && a <= ACT.SPENT),
]);

export const BOSSES: Readonly<Record<BossKind, Boss>> = {
  dictator: {
    name: BOSS_NAMES.dictator,
    role: BOSS_ROLE,
    phases: [PHASE.THRONE, PHASE.SABER, PHASE.STORM, PHASE.SHELL],
    plays: act => act <= ACT.GATHER,
    time: BOSS_TIME,
    map: BOSS_MAP,
    farewell: 0,
    reds: Infinity,
    waves: WAVES,
  },
  // The chief of the Krigare capital, Driftwood Cove (docs/JARL.md; the user, 2026-12-25).
  jarl: {
    name: BOSS_NAMES.jarl,
    role: ROLE.HUNTER,
    phases: [PHASE.HUNT, PHASE.RAGE],
    plays: act => JARL_ACTS.has(act),
    time: 480,
    map: 'landfall',
    farewell: 3 * TICK_HZ,
    reds: 4,
    waves: GUARDS,
    intro: INTRO,
  },
  // The machine of the Terran capital, Cinder Roof (docs/DREADNOUGHT.md; the user, 2026-12-25).
  dreadnought: {
    name: BOSS_NAMES.dreadnought,
    role: ROLE.MARINE,
    phases: [PHASE.FORTRESS, PHASE.CORE],
    plays: act => DREAD_ACTS.has(act),
    time: 480,
    map: 'highline',
    farewell: 3 * TICK_HZ,
    reds: 4,
    waves: GUARDS,
  },
  // The goddess of the wind of the Hyoko capital, Ash Chapel (docs/KAZEHIME.md; the user, 2026-12-25).
  kazehime: {
    name: 'Kazehime',
    role: ROLE.NINJA,
    phases: [PHASE.SUMMONING, PHASE.EYE],
    plays: act => KAZE_ACTS.has(act),
    time: 480,
    map: 'seraphfall',
    farewell: 3 * TICK_HZ,
    reds: 4,
    waves: GUARDS,
  },
};

/** The boss of a rule set or of a roster's word: none, or an unknown one, is the Dictator. */
export const bossOf = (kind: unknown): BossKind => BOSS_KINDS.find(k => k === kind) ?? 'dictator';

/** Whose phase `phase` is; undefined for a number that is nobody's. */
export const bossIn = (phase: number): BossKind | undefined =>
  BOSS_KINDS.find(k => BOSSES[k].phases.includes(phase));
