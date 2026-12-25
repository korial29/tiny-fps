// The music of the Dictator's fight (boss/, the conquest's final boss; the user, 2026-12-19: a final
// boss's, important, epic and frightening). One theme on the palace's leitmotif (PALACE in
// sfx/conquest/ends.ts) in four variations, one a phase, each switched to on a bar line through a
// one-bar fill. The names and numbers the entry reads; the scores are in the lazy chunk (songs.ts).
import { PHASE } from '../../../shared/boss/data';

/** The variations: his throne (phase 1), his saber (2), his storm (3; the user, 2026-12-24), his shell (4),
 * whose tune was written for the bunker it replaced and keeps its name. */
export type TuneId = 'throne' | 'saber' | 'storm' | 'bunker';

/** A variation, or the one-bar fill into it (none into the throne: the fight starts there). */
export type PieceId = TuneId | 'saber-in' | 'storm-in' | 'bunker-in';

/** Every piece the chunk renders, in the order the page's idle time renders them: the first heard first. */
export const PIECES: readonly PieceId[] = [
  'throne',
  'saber-in',
  'saber',
  'storm-in',
  'storm',
  'bunker-in',
  'bunker',
];

/** The variation of each phase (PHASE, as Snapshot.boss tells it). */
export const TUNE_OF: Readonly<Record<number, TuneId>> = {
  [PHASE.THRONE]: 'throne',
  [PHASE.SABER]: 'saber',
  [PHASE.STORM]: 'storm',
  [PHASE.SHELL]: 'bunker',
};

/** The fill played into a variation, on the bar line where the last one stops. */
export const FILL_OF: Readonly<Partial<Record<TuneId, PieceId>>> = {
  saber: 'saber-in',
  storm: 'storm-in',
  bunker: 'bunker-in',
};

/**
 * The tempo of each piece, a fill at its variation's. Whole sixteenths of samples at MUSIC_RATE:
 * the throne slow and stately, the saber's duel twice as fast, the storm a little over it (2,100
 * samples a sixteenth), the bunker the fastest.
 */
export const BPM: Readonly<Record<PieceId, number>> = {
  throne: 75,
  'saber-in': 150,
  saber: 150,
  'storm-in': 157.5,
  storm: 157.5,
  'bunker-in': 175,
  bunker: 175,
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
};

/** Seconds: a bar line nearer than this is too near to start the fill on in time; the next one then. */
export const LEAD = 0.05;

/** Seconds the last variation takes to fade out from the bar line, under the fill's first beat. */
export const FADE = 0.35;
