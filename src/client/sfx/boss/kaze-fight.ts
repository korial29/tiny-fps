// Kazehime's fight heard, the lazy chunk's root (cue.ts loads it on the fight's first snapshot, as the other
// bosses'): her rite's scores (kaze/songs.ts), the conquest's tracker that plays them, and her acts' sounds
// (kaze/), out of the entry.
import { perform } from '../conquest/tracker';
import type { Song } from '../conquest/tracker';
import type { KazePiece, PieceId } from './data';
import { EYE, EYE_IN, RITE } from './kaze/songs';

export { createFight } from './kaze/fight';

export const SCORES: Readonly<Record<KazePiece, Song>> = { rite: RITE, 'eye-in': EYE_IN, eye: EYE };

/** The piece `id` as mono samples at MUSIC_RATE (music.ts), deterministic; one of KAZE_PIECES. */
export const piece = (id: PieceId): Float32Array => perform(SCORES[id as KazePiece]);
