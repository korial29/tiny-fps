// Where the typed text stands in a world's reading (voice/cues.ts, scripts/origins.py). Pure.
import type { Cue } from './voice/cues';

/** The characters out `t` seconds into the reading: evenly through a phrase, none in a silence. */
export const shownAt = (cues: readonly Cue[], t: number): number => {
  let before = 0;
  for (const [to, start, end] of cues) {
    if (t < start) {
      return before;
    }
    if (t < end) {
      return before + Math.floor(((to - before) * (t - start)) / (end - start));
    }
    before = to;
  }
  return before;
};
