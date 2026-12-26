// The Dreadnought's fight heard, the lazy chunk's root (cue.ts loads it on the fight's first snapshot, as the
// Jarl's jarl-fight.ts): its march's scores (dread/songs.ts), the conquest's tracker that plays them, and its acts' sounds
// (dread/), out of the entry.
import { perform } from '../conquest/tracker';
import type { Song } from '../conquest/tracker';
import type { DreadPiece, PieceId } from './data';
import { CORE, CORE_IN, FORTRESS } from './dread/songs';

export { createFight } from './dread/fight';

export const SCORES: Readonly<Record<DreadPiece, Song>> = {
  fortress: FORTRESS,
  'core-in': CORE_IN,
  core: CORE,
};

/** The piece `id` as mono samples at MUSIC_RATE (music.ts), deterministic; one of DREAD_PIECES. */
export const piece = (id: PieceId): Float32Array => perform(SCORES[id as DreadPiece]);
