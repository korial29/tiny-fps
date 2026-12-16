// The conquest's world map and its briefing (the user, 2026-12-16), 8-bit loops. Scores as the
// maps' (held() in score.ts: a letter a note from C4 at a, '.' holds, '-' rests).
import type { Song } from './tracker';

/** Three sections of eight bars, a mask per section (a digit a bar, tracker.ts). */
const A = '999999990000000000000000';
const B = '000000009999999900000000';
const C = '000000000000000099999999';

/**
 * The world map: strategic and steady, in C dorian (its A natural; B natural leads home) at 90
 * bpm, twenty-four bars, about 64 s. The theme on the soft triangle, then on a pulse with an
 * echo, then on a wide pulse at the top; under it a steady arpeggio, an eighth-note triangle bass
 * and a beat that grows from section to section.
 */
export const MAP: Song = {
  bpm: 90,
  steps: 384,
  changes: 'ccabccfg' + 'eebbaafg' + 'ccabafgg',
  table: {
    c: [36, 60, 63, 67, 72],
    a: [44, 60, 63, 68, 72],
    b: [46, 62, 65, 70, 74],
    f: [41, 60, 65, 69, 72],
    g: [43, 62, 67, 71, 74],
    e: [39, 63, 67, 70, 75],
  },
  parts: [
    ...[
      { wave: 1, vol: 0.28, bars: A },
      { wave: 0, duty: 0.25, vol: 0.12, echo: 1, bars: B },
      { wave: 0, duty: 0.5, vol: 0.13, echo: 1, bars: C },
    ].map(t => ({
      ...t,
      score:
        'm.....o.p...t...r...p...o.......m.....k.i...m...k...........----' +
        'm.....o.p...t...u...t...p.......r.....p.o...m...o...........----' +
        't...w...t...p...r.....t.p.......o...r...w...r...o...........----' +
        'p...m...i...m...p.....r.t.......v.....t.r...m...l...........----' +
        't.......p...t...y.......t.......u.....t.r...p...o.....p.r.......' +
        'p.......m...p...r.....p.o...m...o.......l.......h...........----',
      vib: 0.005,
      fall: 8,
      rest: 0.5,
    })),
  ],
  comps: [
    {
      pattern: '0123210123210123',
      wave: 0,
      duty: 0.125,
      vol: 0.045,
      gate: 0.2,
      fall: 1,
      bars: '6666666699999999' + '99999999',
    },
    { pattern: 'R.R.r.R.R.R.r.R.', wave: 1, vol: 0.34, gate: 0.4, fall: 2, rest: 0.5 },
  ],
  kits: [
    { score: 'k...h...s...h...', vol: 0.6, bars: A },
    { score: 'k.h.s.h.k.h.s.h.'.repeat(7) + 'k.h.s.h.s.s.ssss', vol: 0.65, bars: B },
    { score: 'k.hks.h.k.hks.hk'.repeat(7) + 'k.s.s.s.zzzzzzzz', vol: 0.7, bars: C },
  ],
};

/**
 * The briefing: tense, in B minor at 126 bpm, sixteen bars, about 30 s. An ostinato bass on the
 * triangle, arpeggios rising two octaves each half bar and louder bar by bar, a timpani on each
 * change of chord; from the ninth bar a pulse holds long notes over a steady kick, with an echo.
 */
export const BRIEFING: Song = {
  bpm: 126,
  steps: 256,
  changes: 'bbggbbff' + 'eeggbbff',
  table: {
    b: [35, 59, 62, 66, 71],
    g: [43, 59, 62, 67, 71],
    f: [42, 58, 61, 66, 70],
    e: [40, 59, 64, 67, 71],
  },
  parts: [
    {
      score:
        '-'.repeat(128) +
        'l.......q.......t...........s...o...............--------o...q...' +
        's.......o.......l...............n.......k.......g...........----',
      wave: 0,
      duty: 0.5,
      vol: 0.12,
      echo: 2,
      gap: 3,
      vib: 0.006,
      fall: 16,
      rest: 0.6,
    },
  ],
  comps: [
    { pattern: 'R.RrR.RrR.RrR.Rr', wave: 1, vol: 0.36, gate: 0.6, fall: 1, rest: 0.4 },
    {
      pattern: '0123456701234567',
      wave: 0,
      duty: 0.125,
      vol: 0.05,
      gate: 0.2,
      fall: 1,
      bars: '3445566778899999',
    },
  ],
  kits: [
    { score: 't' + '.'.repeat(31), vol: 0.7 },
    { score: 'hhhh', vol: 0.35 },
    {
      score: 'k...k...k...k...'.repeat(7) + 'k...k...s.s.zzzz',
      vol: 0.6,
      bars: '0000999999999999',
    },
  ],
};
