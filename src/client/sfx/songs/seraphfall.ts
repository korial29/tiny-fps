import { chip, finish, hz, key, MUSIC_RATE } from '../music';
import { drum, held } from './score';

/** A sixteenth of Seraphfall's music in samples, at 70 bpm: whole, and so is the loop. */
export const TOLL = (MUSIC_RATE * 15) / 70;
/**
 * Its chords in D minor: the pedal (MIDI), then the organ's three notes. Dm, Bb and Gm over a held
 * D, then A; the lament adds the same on their own roots, F, and E diminished.
 */
export const NAVE: Record<string, number[]> = {
  d: [38, 50, 53, 57],
  b: [38, 50, 53, 58],
  g: [38, 50, 55, 58],
  A: [33, 49, 52, 57],
  D: [38, 53, 57, 62],
  B: [34, 53, 58, 62],
  G: [31, 55, 58, 62],
  F: [29, 53, 57, 60],
  E: [40, 52, 55, 58],
};
/** A chord a bar, eight bars a section: the nave, the procession, the lament. */
export const PROCESSION = 'ddbbggAA' + 'ddbbggAA' + 'DBGADFEA';
/**
 * The bell's motif, a beat a character (see held() in score.ts): it tolls once a bar, then falls
 * from the octave.
 */
export const KNELL = ['j...f...k...f...k...h...e...b...', 'o...j.f.o...k.f.m.k.h...j.e.b...'];
/** The lament that answers it, a sixteenth a character: eight bars of sixteen. */
export const LAMENT =
  'j.......f...j...k.......j...h...h.......k...h...j...h.f.e.......' +
  'f...e.f.j.......m.......k...j...k...j.h.e...h...f...e...b.....--';
/** Each section's drums over a bar (drum() in score.ts): a heartbeat, a march; the last bar rolls. */
export const MARCH = [
  't...............',
  't.....t.t...r...',
  't..rt.t.s..rt.r.',
  't.rrt.rrs.rrsrss',
];

/**
 * Seraphfall's music, an 8-bit dirge: twenty-four bars in D minor at 70 bpm. An organ of pulses in
 * pairs a hair apart, so that they beat, over a pedal on the triangle; a chip bell that tolls the
 * motif with a far echo. The second section adds a broken chord and a funeral march, the third a
 * lament on a hollow pulse over a toccata's sixteenths, whose last chord falls back on the bare
 * nave. Mono at MUSIC_RATE, deterministic, its end joining its start.
 */
export const dirge = (): Float32Array => {
  const mix = new Float32Array(TOLL * 384);
  for (let s = 0; s < 384; s++) {
    const [at, bar, sec, i] = [s * TOLL, s >> 4, s >> 7, s & 15];
    const [root, ...notes] = NAVE[PROCESSION[bar]];
    if (!i) {
      const low = hz(root);
      chip(mix, at, 15.8 * TOLL, () => low, 1, 0, 0.3, 24 * TOLL, 0.5);
      for (const n of notes) {
        for (const r of [0.9985, 1.0015]) {
          const f = hz(n) * r;
          chip(mix, at, 15.8 * TOLL, () => f, 0, 0.25, sec > 1 ? 0.022 : 0.032, 32 * TOLL, 0.5);
        }
      }
    }
    // The bell: the strike on the triangle, its octave and the minor third over it die first.
    if (sec < 2 && !(i & 3) && held(KNELL[sec], (s >> 2) & 31)) {
      const f = hz(key(KNELL[sec], (s >> 2) & 31));
      for (let e = 0; e < 3; e++) {
        const [t, v] = [at + 6 * e * TOLL, 0.35 ** e];
        chip(mix, t, 12 * TOLL, () => f, 1, 0, 0.3 * v, 12 * TOLL);
        chip(mix, t, 6 * TOLL, () => 2 * f, 0, 0.5, 0.07 * v, 6 * TOLL);
        chip(mix, t, 1.5 * TOLL, () => 2.378 * f, 0, 0.125, 0.05 * v, 1.5 * TOLL);
      }
    }
    const k = sec > 1 ? held(LAMENT, s & 127) : 0;
    if (k) {
      const f = hz(key(LAMENT, s & 127));
      const sing = (j: number) => f * (1 + 0.008 * Math.sin(j / 680) * Math.min(1, j / TOLL / 3));
      for (let e = 0; e < 2; e++) {
        const [t, v] = [at + 3 * e * TOLL, 0.35 ** e];
        chip(mix, t, (k - 0.2) * TOLL, sing, 0, 0.5, 0.13 * v, 10 * TOLL, 0.5);
        chip(mix, t, (k - 0.2) * TOLL, j => 2 * sing(j), 0, 0.125, 0.03 * v, 8 * TOLL, 0.3);
      }
    }
    // The broken chord: eighths in the procession, the toccata's sixteenths under the lament.
    if (sec > 1 || (sec && !(i & 1))) {
      const n = [...notes, notes[0] + 12][[0, 1, 2, 3, 2, 1, 2, 1][(sec > 1 ? i : i >> 1) & 7]];
      chip(mix, at, (sec > 1 ? 0.8 : 1.6) * TOLL, () => hz(n + 12), 0, 0.125, 0.05, 2 * TOLL, 0.1);
    }
    drum(mix, at, TOLL, MARCH[bar == 23 ? 3 : sec][i]);
  }
  // No beat to fold in: each section has its own.
  return finish(mix, new Float32Array(mix.length / 2));
};
