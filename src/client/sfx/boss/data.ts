// The music of the bosses' fights: Kazehime's (kaze/songs.ts; docs/KAZEHIME.md, 2026-12-26), a rite in a Japanese
// scale, then torn; the Dreadnought's (dread/songs.ts; docs/DREADNOUGHT.md, 2026-12-25), a march
// in two variations; the Jarl's (jarl/songs.ts; docs/JARL.md, 2026-12-25) is a war theme of
// his own, two variations; the rest is the Dictator's.
// The music of the Dictator's fight (boss/, the conquest's final boss; the user, 2026-12-19: a final
// boss's, important, epic and frightening). One theme on the palace's leitmotif (PALACE in
// sfx/conquest/ends.ts) in four variations, one a phase, each switched to on a bar line through a
// one-bar fill. The names and numbers the entry reads; the scores are in the lazy chunk (songs.ts).
import { PHASE } from '../../../shared/boss/data';

/** The variations: his throne (phase 1), his saber (2), his storm (3; the user, 2026-12-24), his shell (4),
 * whose tune was written for the bunker it replaced and keeps its name; the Jarl's axe and his claws; the Dreadnought whole, then bare; Kazehime called, then in the eye. */
export type TuneId =
  | 'throne'
  | 'saber'
  | 'storm'
  | 'bunker'
  | 'hunt'
  | 'rage'
  | 'fortress'
  | 'core'
  | 'rite'
  | 'eye';

/** A variation, or the one-bar fill into it (none into the throne nor the hunt: the fight starts there). */
export type PieceId = DictatorPiece | JarlPiece | DreadPiece | KazePiece;
export type DictatorPiece =
  | Exclude<TuneId, 'hunt' | 'rage' | 'fortress' | 'core' | 'rite' | 'eye'>
  | 'saber-in'
  | 'storm-in'
  | 'bunker-in';
export type JarlPiece = 'hunt-in' | 'hunt' | 'rage-in' | 'rage';
export type DreadPiece = 'fortress' | 'core-in' | 'core';
export type KazePiece = 'rite' | 'eye-in' | 'eye';

/** Every piece the Dictator's chunk renders, in the order the page's idle time renders them: the first heard first. */
export const PIECES: readonly DictatorPiece[] = [
  'throne',
  'saber-in',
  'saber',
  'storm-in',
  'storm',
  'bunker-in',
  'bunker',
];

/** The Jarl's, the same way: his cinematic's sting (jarl/songs.ts HUNT_IN), which leads into the hunt (player.ts lead()), before it. */
export const JARL_PIECES: readonly JarlPiece[] = ['hunt-in', 'hunt', 'rage-in', 'rage'];

/** The Dreadnought's. */
export const DREAD_PIECES: readonly DreadPiece[] = ['fortress', 'core-in', 'core'];

/** Kazehime's. */
export const KAZE_PIECES: readonly KazePiece[] = ['rite', 'eye-in', 'eye'];

/** The variation of each phase (PHASE, as Snapshot.boss tells it). */
export const TUNE_OF: Readonly<Record<number, TuneId>> = {
  [PHASE.THRONE]: 'throne',
  [PHASE.SABER]: 'saber',
  [PHASE.STORM]: 'storm',
  [PHASE.SHELL]: 'bunker',
  [PHASE.HUNT]: 'hunt',
  [PHASE.RAGE]: 'rage',
  [PHASE.FORTRESS]: 'fortress',
  [PHASE.CORE]: 'core',
  [PHASE.SUMMONING]: 'rite',
  [PHASE.EYE]: 'eye',
};

/** The fill played into a variation, on the bar line where the last one stops. */
export const FILL_OF: Readonly<Partial<Record<TuneId, PieceId>>> = {
  saber: 'saber-in',
  storm: 'storm-in',
  bunker: 'bunker-in',
  rage: 'rage-in',
  core: 'core-in',
  eye: 'eye-in',
};

/**
 * The tempo of each piece, a fill at its variation's. Whole sixteenths of samples at MUSIC_RATE:
 * the throne slow and stately, the saber's duel twice as fast, the storm a little over it (2,100
 * samples a sixteenth), the bunker the fastest. The Jarl's hunt heavy, his rage exactly twice as fast; the Dreadnought's march, then half as fast again;
 * Kazehime's rite the slowest of all, her eye more than twice as fast (2,000 samples a sixteenth).
 */
export const BPM: Readonly<Record<PieceId, number>> = {
  throne: 75,
  'saber-in': 150,
  saber: 150,
  'storm-in': 157.5,
  storm: 157.5,
  'bunker-in': 175,
  bunker: 175,
  'hunt-in': 94.5,
  hunt: 94.5,
  'rage-in': 189,
  rage: 189,
  fortress: 105,
  'core-in': 157.5,
  core: 157.5,
  rite: 73.5,
  'eye-in': 165.375,
  eye: 165.375,
};

/**
 * A piece's gain on the bus, 1 when absent. A fill's bar is dense and brought to the same peak as
 * the loops (finish() in music.ts): over the last variation's fade it came out about twice as loud
 * as the loop after it (the switch's render, 2026-12-19).
 */
export const GAIN: Readonly<Partial<Record<PieceId, number>>> = {
  'saber-in': 0.55,
  'storm-in': 0.55,
  'bunker-in': 0.6,
  'rage-in': 0.55,
  'hunt-in': 0.7,
  'core-in': 0.55,
  'eye-in': 0.55,
};

/** Seconds: a bar line nearer than this is too near to start the fill on in time; the next one then. */
export const LEAD = 0.05;

/** Seconds the last variation takes to fade out from the bar line, under the fill's first beat. */
export const FADE = 0.35;
