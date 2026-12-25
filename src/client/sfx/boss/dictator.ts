// The Dictator's fight heard, the lazy chunk's root (boss/cue.ts loads it on the fight's first
// snapshot): the scores (songs.ts), the conquest's tracker that plays them, and his acts' and his
// lightning's sounds (blows/), out of the entry.
import { perform } from '../conquest/tracker';
import type { Song } from '../conquest/tracker';
import type { DictatorPiece, PieceId } from './data';
import { BUNKER, BUNKER_IN, SABER, SABER_IN, STORM, STORM_IN, THRONE } from './songs';

export { createFight } from './blows/fight';

export const SCORES: Readonly<Record<DictatorPiece, Song>> = {
  throne: THRONE,
  'saber-in': SABER_IN,
  saber: SABER,
  'storm-in': STORM_IN,
  storm: STORM,
  'bunker-in': BUNKER_IN,
  bunker: BUNKER,
};

/** The piece `id` as mono samples at MUSIC_RATE (music.ts), deterministic; one of PIECES. */
export const piece = (id: PieceId): Float32Array => perform(SCORES[id as DictatorPiece]);
