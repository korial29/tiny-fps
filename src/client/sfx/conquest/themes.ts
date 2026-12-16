// The conquest's nine 8-bit themes (the user, 2026-12-16), each rendered when asked: the page
// imports this chunk on demand (import()) and renders a theme the first time its scene opens.
import { FALLEN, PALACE } from './ends';
import { BRIEFING, MAP } from './campaign';
import { HYOKO, KRIGARE, TERRAN } from './intros';
import { LOST, WON } from './stings';
import { perform } from './tracker';
import type { Song } from './tracker';
import type { ThemeId } from './ids';

export const SONGS: Readonly<Record<ThemeId, Song>> = {
  'intro-terran': TERRAN,
  'intro-hyoko': HYOKO,
  'intro-krigare': KRIGARE,
  map: MAP,
  briefing: BRIEFING,
  won: WON,
  lost: LOST,
  fallen: FALLEN,
  palace: PALACE,
};

/** The theme `id` as mono samples at MUSIC_RATE (music.ts), deterministic. */
export const theme = (id: ThemeId): Float32Array => perform(SONGS[id]);
