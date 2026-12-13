import { chip, finish, hz, key, MUSIC_RATE } from '../music';
import { drum, held } from './score';

/** A sixteenth of Landfall's music in samples, at 90 bpm: whole, and so is the loop. */
export const SWELL = (MUSIC_RATE * 15) / 90;
/**
 * Its chords in A minor: the bass's root (MIDI), then the four notes the swell climbs, over two
 * octaves. b is B flat with its raised fourth, the suspense's chord; e is E7, which leads home.
 */
export const SHOALS: Record<string, number[]> = {
  a: [45, 52, 57, 59, 60],
  f: [41, 53, 57, 60, 64],
  d: [38, 50, 57, 60, 65],
  e: [40, 52, 56, 59, 62],
  b: [46, 53, 58, 62, 64],
  c: [48, 52, 55, 60, 62],
  g: [43, 50, 55, 59, 64],
};
/** A chord a bar, eight bars a section: the calm, the search, the action, the ebb. */
export const CHANGES_SEA = 'aaffaabe' + 'aaffddbe' + 'afcgafbe' + 'aaffddee';
/** The lead (held() in score.ts), a sixteenth a character, a section a line. */
export const DRIFT = [
  '--------e...j...l.......m...l...j.......----------------f...j...' +
    'q.......o...m...l.......j.......k.......j...f...e.......i.......',
  'e...j...l...m...q.......l...m...r.......q...m...j.......--j.l.m.' +
    'o.......f...j...r...q...o.......r.......k...o...i...l...q.....--',
  'q..q..q.m...j...r..r..q.m.......q..q..t.q...m...o..o..q.l.......' +
    'q..q..q.v...q...r..q..m.j...m...r..r..o.k...o...q...o...l...i...',
  'j.......e.......l.......m.......r.......q.......m.......j.......' +
    'o.......m...j...f.......j.......l.......q.......i.......e.....--',
];
/** The swell: the step of the chord each sixteenth plays, up the wave and down its back. */
export const WAVE = [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 2, 1];
/** The bass's hits in a bar, R its root and r an octave up: a heartbeat that quickens, then rests. */
export const PULSE_SEA = [
  'R.R.............',
  'R.R...R.R.R...R.',
  'R.RR.RR.R.RR.RrR',
  'R.......R.......',
];
/** Each section's drums over a bar (drum() in score.ts), then the last bars of the second and third. */
export const KIT_SEA = [
  't.t.............',
  'k..h..h.s..h..h.',
  'k.hks.hkk.hks.hh',
  't...............',
  'k..h..h.s.s.s.ss',
  'k.t.t.s.t.s.ssss',
];

/**
 * A wave that breaks over two bars: the chip's noise, its pitch and its volume (in sixteen steps)
 * rising to the crest and drawing back, silent at both ends.
 */
const surf = (): Float32Array => {
  const out = new Float32Array(32 * SWELL);
  const n = out.length;
  const crest = (j: number) => Math.sin(Math.PI * (j / n) ** 0.8) ** 2;
  chip(out, 0, n, j => 2500 + 6500 * crest(j), 2, 1, 1, 1, 1);
  for (let j = 0; j < n; j++) {
    out[j] *= Math.round(16 * crest(j - (j & 255))) / 16;
  }
  return out;
};

/**
 * Landfall's music, 8-bit: suspense and action round a crash, calm as the sea (the user,
 * 2026-12-13, who turned down a calypso). Thirty-two bars in A minor at 90 bpm. Under all of it an
 * arpeggio climbs and falls a bar at a time, louder at its crest, and a wave of noise breaks every
 * two bars. The calm: a far triangle, a heartbeat and the wreck's beacon. The search: a thin pulse
 * and a light beat. The action: a wide pulse in threes over a driving bass. The ebb: the triangle
 * and the beacon again. Mono at MUSIC_RATE, deterministic, its end joining its start.
 */
export const tide = (): Float32Array => {
  const mix = new Float32Array(SWELL * 512);
  const foam = surf();
  for (let s = 0; s < 512; s++) {
    const [at, bar, sec, i] = [s * SWELL, s >> 4, s >> 7, s & 15];
    const calm = sec == 0 || sec == 3;
    const [root, ...notes] = SHOALS[CHANGES_SEA[bar]];
    if (!(s & 31)) {
      const vol = calm ? 0.07 : 0.05;
      for (let j = 0; j < foam.length; j++) {
        mix[at + j] += vol * foam[j];
      }
      // The wreck's beacon: two short pings on E, the key's fifth, and their echoes.
      for (let e = 0; calm && e < 6; e++) {
        const t = at + (8 + (e & 1) + 3 * (e >> 1)) * SWELL;
        chip(mix, t, 0.6 * SWELL, () => hz(88), 0, 0.5, 0.035 * 0.45 ** (e >> 1), 0.6 * SWELL);
      }
    }
    const w = WAVE[i];
    const n = notes[w & 3] + 12 * (w >> 2);
    const vol = (sec == 2 ? 0.05 : 0.04) * (1 + w / 7);
    chip(mix, at, 1.8 * SWELL, () => hz(n), 0, 0.25, vol, 2 * SWELL, 0.1);
    const k = held(DRIFT[sec], s & 127);
    if (k) {
      const f = hz(key(DRIFT[sec], s & 127));
      const sing = (j: number) => f * (1 + 0.006 * Math.sin(j / 700) * Math.min(1, j / SWELL / 4));
      const [wave, duty, loud] = [
        [1, 0, 0.26],
        [0, 0.25, 0.11],
        [0, 0.5, 0.12],
        [1, 0, 0.26],
      ][sec];
      for (let e = 0; e < 3; e++) {
        const len = (k - 0.3) * SWELL;
        chip(mix, at + 3 * e * SWELL, len, sing, wave, duty, loud * 0.4 ** e, 9 * SWELL, 0.35);
      }
    }
    const b = PULSE_SEA[sec][i];
    if (b != '.') {
      const f = hz(root + (b == 'r' ? 12 : 0));
      const len = sec == 3 ? 7 : 1.5;
      chip(mix, at, len * SWELL, () => f, 1, 0, 0.32, (len + 1) * SWELL, 0.3);
    }
    const kit = KIT_SEA[bar == 15 ? 4 : bar == 23 ? 5 : sec];
    drum(mix, at, SWELL, kit[i], sec == 2 ? 0.8 : 0.6);
  }
  // No beat to fold in: each section has its own.
  return finish(mix, new Float32Array(mix.length / 2));
};
