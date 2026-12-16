// The conquest's two endings (the user, 2026-12-16), 8-bit loops under their screens. Scores as
// the maps' (held() in score.ts: a letter a note from C4 at a, '.' holds, '-' rests).
import type { Song } from './tracker';

/**
 * The conquest lost: a sombre finale in A minor at 63 bpm, eight bars, about 30 s. A lament on
 * the triangle with a long echo, a low pulse that tolls once a bar, a slow plucked chord, a far
 * timpani and the wind over the empty arena.
 */
export const FALLEN: Song = {
  bpm: 63,
  steps: 128,
  changes: 'afdeafge',
  table: {
    a: [33, 57, 60, 64],
    f: [29, 57, 60, 65],
    d: [38, 57, 62, 65],
    e: [28, 56, 59, 64],
    g: [31, 55, 59, 62],
  },
  parts: [
    {
      score:
        'q.......m...j...r.....q.m.......o.......r...v...u.....r.q.......' +
        'v.......q...m...r...q...o...m...l...o...t...r...q...........----',
      wave: 1,
      vol: 0.3,
      vib: 0.008,
      echo: 2,
      gap: 6,
      decay: 0.35,
      fall: 10,
      rest: 0.5,
    },
  ],
  comps: [
    { pattern: 'r'.padEnd(16, '.'), shift: 12, wave: 0, duty: 0.5, vol: 0.06, gate: 4, fall: 6 },
    { pattern: 'R'.padEnd(16, '.'), wave: 1, vol: 0.32, gate: 1, fall: 14, rest: 0.4 },
    { pattern: '0...1...2...1...', wave: 0, duty: 0.125, vol: 0.04, gate: 1, fall: 3 },
  ],
  kits: [{ score: 't'.padEnd(32, '.'), vol: 0.6 }],
  wind: 0.025,
  breath: 2,
};

/**
 * The palace: grand and uneasy, the Dictator's false kindness, in D major at 90 bpm, sixteen
 * bars, about 43 s. A pompous dotted tune on a wide pulse, a twin an octave down detuned so that
 * the two beat, and chords that turn wrong: G with a C sharp, B flat, G minor, E flat. Under it a
 * stately arpeggio, a triangle bass in half notes, timpani and a slow beat.
 */
export const PALACE: Song = {
  bpm: 90,
  steps: 256,
  changes: 'DDLD' + 'BGEA' + 'DFGg' + 'DeBA',
  table: {
    D: [38, 62, 66, 69, 74],
    L: [43, 61, 67, 71, 74],
    B: [46, 62, 65, 70, 74],
    G: [43, 62, 67, 71, 74],
    E: [40, 59, 64, 67, 71],
    A: [45, 61, 64, 67, 69],
    F: [42, 61, 66, 69, 73],
    g: [43, 62, 67, 70, 74],
    e: [39, 63, 67, 70, 75],
  },
  parts: [
    ...[
      { wave: 0, duty: 0.5, vol: 0.13, vib: 0.004 },
      { wave: 0, duty: 0.25, vol: 0.06, shift: -12, cents: 18 },
    ].map(t => ({
      ...t,
      score:
        'o.....o.s...v...{.......z...v...x.....v.t...z...v...........----' +
        'w.....v.r...o...t.....v.x...t...q.....s.t...x...v.......t...n...' +
        'o.....s.v...{...z.....v.s.......x.....v.t...x...w.......v...t...' +
        's.....q.o...v...t.....w.|.......{.....y.w...r...v.....t.q...n...',
      fall: 8,
      rest: 0.55,
    })),
  ],
  comps: [
    { pattern: '0123432101234321', wave: 0, duty: 0.125, vol: 0.045, gate: 0.2, fall: 1 },
    { pattern: 'R.......5.......', wave: 1, vol: 0.36, gate: 0.5, fall: 7, rest: 0.4 },
  ],
  kits: [
    { score: 't'.padEnd(64, '.'), vol: 0.7 },
    { score: 'k.......s.....s.'.repeat(15) + 'k.......s.s.zzzz', vol: 0.55 },
    { score: '....h.......h...', vol: 0.4 },
  ],
};
