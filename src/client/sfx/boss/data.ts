// The music of the Dictator's fight (boss/, the conquest's final boss; the user, 2026-12-19: a final
// boss's, important, epic and frightening). One theme on the palace's leitmotif (PALACE in
// sfx/conquest/ends.ts) in three variations, one a phase, each switched to on a bar line through a
// one-bar fill. The names and numbers the entry reads; the scores are in the lazy chunk (songs.ts).
import { PHASE } from '../../../shared/boss/data';

/** The three variations: his throne (phase 1), his saber (2), his bunker (3). */
export type TuneId = 'throne' | 'saber' | 'bunker';

/** A variation, or the one-bar fill into it (none into the throne: the fight starts there). */
export type PieceId = TuneId | 'saber-in' | 'bunker-in';

/** Every piece the chunk renders, in the order the page's idle time renders them: the first heard first. */
export const PIECES: readonly PieceId[] = ['throne', 'saber-in', 'saber', 'bunker-in', 'bunker'];

/** The variation of each phase (PHASE, as Snapshot.boss tells it). */
export const TUNE_OF: Readonly<Record<number, TuneId>> = {
  [PHASE.THRONE]: 'throne',
  [PHASE.SABER]: 'saber',
  [PHASE.BUNKER]: 'bunker',
};

/** The fill played into a variation, on the bar line where the last one stops. */
export const FILL_OF: Readonly<Partial<Record<TuneId, PieceId>>> = {
  saber: 'saber-in',
  bunker: 'bunker-in',
};

/**
 * The tempo of each piece, a fill at its variation's. Whole sixteenths of samples at MUSIC_RATE:
 * the throne slow and stately, the saber's duel twice as fast, the bunker the fastest.
 */
export const BPM: Readonly<Record<PieceId, number>> = {
  throne: 75,
  'saber-in': 150,
  saber: 150,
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
  'bunker-in': 0.6,
};

/** Seconds: a bar line nearer than this is too near to start the fill on in time; the next one then. */
export const LEAD = 0.05;

/** Seconds the last variation takes to fade out from the bar line, under the fill's first beat. */
export const FADE = 0.35;

/**
 * The crowd round the arena (crowd.ts, stands.ts; the main session, 2026-12-19): a murmur that
 * loops, and a shout on each stir of the excitement (boss/excite.ts): an "ooh" at his laugh, a
 * cheer at a guard down or a big hit, a roar at a phase, the great roar of the win.
 */
export type ShoutId = 'jeer' | 'cheer' | 'roar' | 'win';
export type CrowdId = 'murmur' | ShoutId;

/** Every crowd sound, rendered after the music's pieces: the murmur first. */
export const CROWD: readonly CrowdId[] = ['murmur', 'jeer', 'cheer', 'roar', 'win'];

/** The shout each stir draws. */
export const SHOUT_OF: Readonly<Record<string, ShoutId>> = {
  laugh: 'jeer',
  guard: 'cheer',
  hit: 'cheer',
  phase: 'roar',
  win: 'win',
};

/**
 * The crowd's gains on the music's bus, under the music (which plays at 1): the murmur from calm
 * (excitement 0) to wild (1), each shout's; the murmur's speed, so its pitch, from calm to wild.
 * The bus is the music's, so the crowd ducks under the announcer and stays under the gunfire.
 */
export const MURMUR = [0.1, 0.55] as const;
export const MURMUR_RATE = [0.92, 1.12] as const;
export const SHOUT: Readonly<Record<ShoutId, number>> = {
  jeer: 0.35,
  cheer: 0.45,
  roar: 0.6,
  win: 0.8,
};

/** Seconds each crowd sound lasts: the murmur's loop, then the shouts. */
export const CROWD_SECONDS: Readonly<Record<CrowdId, number>> = {
  murmur: 8,
  jeer: 1.4,
  cheer: 1.6,
  roar: 2.4,
  win: 5,
};
