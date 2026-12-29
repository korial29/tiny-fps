// The caves' music (docs/CAVES.md; the user, 2026-12-13: 8-bit), written for the conquest's tracker (sfx/conquest/tracker.ts: a
// letter a note from C4 at a, '.' holds, '-' rests). HOLLOW and SWARM are one piece in two layers, of one length and on
// the same chords: the second comes in over the first with an ambush and leaves with it (player.ts).
import type { Song } from '../conquest/tracker';

/**
 * The caves' chords in D minor, the root first. Each keeps the ninth or the sharp fourth over it, which neither settles nor
 * threatens: a dark that is worth looking at.
 */
const DEEP: Readonly<Record<string, readonly number[]>> = {
  // D minor with its ninth.
  d: [38, 57, 62, 64, 69],
  // B flat major with an E: the sharp fourth.
  B: [34, 57, 62, 64, 65],
  // E flat major with an A, the same a semitone over home.
  E: [39, 58, 62, 67, 69],
  // G minor with its ninth.
  g: [43, 58, 62, 65, 69],
  // A with its fourth, unresolved.
  A: [33, 57, 62, 64, 67],
};
const WAY = 'dBEdgBEA';

/** The seconds a loop of HOLLOW and of SWARM lasts, both. */
export const LOOP = 51.2;

/**
 * The calm: sixteen slow bars, two a chord, at 75 bpm. A glass bell of a thin pulse says a few notes and lets the rock
 * answer them; crystals glint in a fast arpeggio, a bar out of two or fewer; under them one long triangle and a heart
 * that beats every other bar. Its last bars are all but silent: the cave's own drops are heard there.
 */
export const HOLLOW: Song = {
  bpm: 75,
  steps: 256,
  changes: WAY,
  per: 32,
  table: DEEP,
  parts: [
    { wave: 0, duty: 0.125, vol: 0.13, shift: 0, echo: 3, gap: 3, decay: 0.5 },
    { wave: 1, vol: 0.12, shift: -12, echo: 1, gap: 6, decay: 0.4 },
  ].map(t => ({
    ...t,
    score:
      'o.......q.......v...............' +
      'r.......q.......o.......--------' +
      't.......v.......w...v...o.......' +
      'q...............----------------' +
      'r.......t.......v.......w...v...' +
      'q...............--------o...q...' +
      't...............----------------' +
      '--------q.......----------------',
    fall: 7,
    rest: 0.12,
    vib: 0.004,
  })),
  comps: [
    {
      pattern: '01234567--------' + '----------------',
      wave: 0,
      duty: 0.125,
      vol: 0.045,
      shift: 12,
      gate: 0.3,
      fall: 2,
      echo: 2,
      gap: 6,
      decay: 0.5,
      bars: '0900907090009000',
    },
    {
      pattern: '--------7654321-',
      wave: 0,
      duty: 0.25,
      vol: 0.032,
      shift: 12,
      gate: 0.3,
      fall: 2,
      echo: 2,
      gap: 6,
      decay: 0.5,
      bars: '0009000400700000',
    },
    {
      pattern: 'R'.padEnd(32, '.'),
      wave: 1,
      vol: 0.26,
      gate: 1,
      fall: 40,
      rest: 0.45,
      bars: '99999999999999997',
    },
    {
      pattern: '1'.padEnd(32, '.'),
      wave: 0,
      duty: 0.5,
      vol: 0.022,
      gate: 2,
      fall: 32,
      rest: 0.4,
      cents: 7,
      bars: '9999999999990000',
    },
  ],
  kits: [{ score: 't..t'.padEnd(32, '.'), vol: 0.35, bars: '9999999999999900' }],
  wind: 0.008,
  breath: 4,
};

/**
 * The ambush: the same chords twice as fast, 150 bpm, thirty-two bars, four a chord. A triangle bass that gallops in octaves, a
 * sixteenth arpeggio, brass stabs off the beat and the noise's drums; over them, from the second chord on, a cry of
 * a lead on the chord's own notes, so that it bites wherever the player's fight starts.
 */
export const SWARM: Song = {
  bpm: 150,
  steps: 512,
  changes: WAY,
  per: 64,
  table: DEEP,
  comps: [
    { pattern: 'R.RrR.RrR.RrR.rR', wave: 1, vol: 0.4, gate: 0.3, fall: 2, rest: 0.4 },
    {
      pattern: '0123412301234321',
      wave: 0,
      duty: 0.125,
      vol: 0.045,
      shift: 12,
      gate: 0.2,
      fall: 1,
    },
    {
      pattern: 'R..R..R.--R..R..',
      wave: 0,
      duty: 0.5,
      vol: 0.08,
      shift: 12,
      gate: 0.6,
      fall: 2,
      bend: 1,
    },
    {
      pattern: '5..5..5.--5..5..',
      wave: 0,
      duty: 0.25,
      vol: 0.05,
      shift: 12,
      gate: 0.6,
      fall: 2,
      bend: 1,
    },
    {
      pattern: '3...2...3.......' + '4.....3.2.......' + '3...2...1...2...' + '3...........----',
      wave: 0,
      duty: 0.25,
      vol: 0.1,
      shift: 12,
      gate: 0.4,
      fall: 8,
      rest: 0.5,
      vib: 0.008,
      bend: 2,
      echo: 1,
      bars: '0000' + '99999999' + '0000' + '9999999999999999',
    },
  ],
  kits: [
    { score: 'k.h.s.hkk.h.s.h.'.repeat(3) + 'k.h.s.hkk.s.sszz', vol: 0.75 },
    { score: 't'.padEnd(64, '.'), vol: 0.7 },
  ],
};

/** The clearing's chords, D major at last, the caves' own home turned to the light. */
const OPEN: Readonly<Record<string, readonly number[]>> = {
  D: [38, 62, 66, 69, 74],
  A: [45, 61, 64, 69, 73],
  b: [35, 62, 66, 71, 74],
  G: [43, 62, 67, 71, 74],
};

/**
 * The clearing: sixteen bars at 105 bpm. The bell's first notes (D, E, A) come back in D major and go on up; a
 * light arpeggio, a bass that walks, brushes of noise for drums. Short, warm, on its toes: the ship waits.
 */
export const DAYLIGHT: Song = {
  bpm: 105,
  steps: 256,
  changes: 'DAbGDAGA' + 'bGDAGADD',
  table: OPEN,
  parts: [
    { wave: 0, duty: 0.25, vol: 0.12, echo: 2, gap: 3, decay: 0.35 },
    { wave: 1, vol: 0.12, shift: -12 },
  ].map(t => ({
    ...t,
    score:
      'o...q...v.......' +
      'u...v...q.......' +
      's.....q.o...s...' +
      't.....s.q...o...' +
      'o...q...v...x...' +
      'z.....x.v.......' +
      't...v...s...q...' +
      'q...........----' +
      's.....t.s...q...' +
      'o.....q.l.......' +
      'j...o...s.....v.' +
      'u...s...q.......' +
      't...v...x...v...' +
      'u...v...x...z...' +
      '{...............' +
      '........--------',
    fall: 10,
    rest: 0.45,
    vib: 0.006,
    gate: 0.4,
  })),
  comps: [
    {
      pattern: '0123432101234321',
      wave: 0,
      duty: 0.125,
      vol: 0.04,
      shift: 12,
      gate: 0.4,
      fall: 2,
      rest: 0.1,
    },
    { pattern: 'R...r...5...r.R.', wave: 1, vol: 0.32, gate: 0.6, fall: 4, rest: 0.5 },
    {
      pattern: '1'.padEnd(16, '.'),
      wave: 0,
      duty: 0.5,
      vol: 0.025,
      gate: 0.5,
      fall: 16,
      rest: 0.6,
    },
  ],
  kits: [{ score: 'k...h.h.s...h.hh', vol: 0.55, bars: '4499999999999960' }],
};
