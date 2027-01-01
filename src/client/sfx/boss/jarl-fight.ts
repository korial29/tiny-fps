// The Jarl's fight heard, the lazy chunk's root (cue.ts loads it on the fight's first snapshot, as the
// Dictator's dictator.ts): his war theme's scores (jarl/songs.ts), the conquest's tracker that plays them, and
// his acts' sounds (jarl/), out of the entry.
import { perform } from '../conquest/tracker';
import type { Song } from '../conquest/tracker';
import type { JarlPiece, PieceId } from './data';
import { HUNT, HUNT_IN, RAGE, RAGE_IN } from './jarl/songs';

export { createFight } from './jarl/fight';

export const SCORES: Readonly<Record<JarlPiece, Song>> = {
  'hunt-in': HUNT_IN,
  hunt: HUNT,
  'rage-in': RAGE_IN,
  rage: RAGE,
};

/** The piece `id` as mono samples at MUSIC_RATE (music.ts), deterministic; one of JARL_PIECES. */
export const piece = (id: PieceId): Float32Array => perform(SCORES[id as JarlPiece]);
