// What the maps' 8-bit songs share: reading a line of a score, and the noise channel's drums.
import { chip, MUSIC_RATE } from '../music';

/**
 * The steps the note at `s` of `line` lasts, 0 when none starts there: a letter starts a note (from
 * C4 at a, key() in music.ts), '.' holds it, '-' rests. The line loops.
 */
export const held = (line: string, s: number): number => {
  if (line[s % line.length] < 'a') {
    return 0;
  }
  let k = 1;
  while (line[(s + k) % line.length] == '.') {
    k++;
  }
  return k;
};

/**
 * Adds the drum `d` to `to` at sample `at`, `step` samples a sixteenth: k kick, t tom (a timpani's
 * drop), s snare, h hat, r a soft low roll of noise; anything else is a rest.
 */
export const drum = (to: Float32Array, at: number, step: number, d: string, vol = 1) => {
  if (d == 'k') {
    chip(to, at, step, j => 140 * 2 ** (-j / 900), 1, 0, 0.5 * vol, step);
  } else if (d == 't') {
    chip(to, at, 2 * step, j => 73.4 * (1 + 0.5 * 2 ** (-j / 500)), 1, 0, 0.45 * vol, 2 * step);
  } else if (d == 's') {
    chip(to, at, step, () => 7000, 2, 1, 0.14 * vol, step);
  } else if (d == 'h') {
    chip(to, at, step / 3, () => MUSIC_RATE, 2, 6, 0.055 * vol, step / 3);
  } else if (d == 'r') {
    chip(to, at, step, () => 1800, 2, 1, 0.1 * vol, 1.5 * step);
  }
};
