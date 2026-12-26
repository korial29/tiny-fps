// The Dreadnought's march (docs/DREADNOUGHT.md; the user, 2026-12-25: "a dreadnought, a big robot"), scored
// as the other bosses' (../songs.ts, ../jarl/songs.ts) and played by the same tracker. The Terrans' own: a
// brass call in C minor, the tonic hammered then the leap of a fifth, square and sure, with their major
// sixth and seventh in it; under it a machine: a piston of a bass, an anvil, steam between the beats. No tuned
// tom, no horn that slides, no flat second: those are the Jarl's.
import type { Comp, Song } from '../../conquest/tracker';
import { BPM } from '../data';
import { organ } from '../organ';

/** The chords: the root first, then the notes the comps read. */
const CHORDS: Readonly<Record<string, readonly number[]>> = {
  c: [36, 60, 63, 67, 72],
  A: [44, 60, 63, 68, 72],
  B: [46, 58, 62, 65, 70],
  E: [39, 58, 63, 67, 70],
  // F major, the Terrans' bright sixth, and F minor.
  F: [41, 60, 65, 69, 72],
  f: [41, 60, 65, 68, 72],
  G: [43, 59, 62, 67, 71],
};

/** A brass section: two pulses a little apart, a triangle an octave under. Square attacks, no slide. */
const BRASS = [
  { wave: 0, duty: 0.25, vol: 0.12, bend: 1 },
  { wave: 0, duty: 0.5, vol: 0.055, cents: 11 },
  { wave: 1, vol: 0.12, shift: -12 },
];

/** The anvil: the noise channel's metallic ring, one note high. */
const anvil = (pattern: string, vol: number): Comp => ({
  ...{ pattern, wave: 2, duty: 6, vol, shift: 62, gate: 0.2, fall: 2.5 },
});

/** The piston: the root down, its fifth back up, a rest cut dry between. */
const piston = (pattern: string, vol: number): Comp => ({
  ...{ pattern, wave: 1, vol, gate: 0.35, fall: 4, rest: 0.6 },
});

/**
 * FORTRESS: a heavy march at 105 bpm. The call low over the piston and the anvil; an octave up, a gear train
 * of an arpeggio turning in it; then the fleet's anthem in E flat over an organ, and down again. 24 bars, 55 s.
 */
export const FORTRESS: Song = {
  bpm: BPM.fortress,
  steps: 384,
  changes: 'cABFcAfG' + 'cABFEfBG' + 'EBAEcfGc',
  table: CHORDS,
  parts: BRASS.map((t, i) => ({
    ...t,
    score:
      'a..aa...h.......i...h...f...d...f..ff...k.......j...h.......----' +
      'a..aa...h.......m...k...i...h...f...h...i...f...h...........----' +
      'm..mm...t.......u...t...r...p...r..rr...w.......v...t.......t.r.' +
      'p..pp...w.......u...t...r...t...r...p...o...k...o.....l.....----' +
      'p...r...t.......w.......t...r...u...t...r...p...t...........----' +
      'y...w...u...t...u.....t.r.......l..ll...t...r...m...........----',
    fall: 9,
    rest: 0.65,
    gate: 0.4,
    ...(i ? {} : { echo: 1, gap: 2, decay: 0.3 }),
  })),
  comps: [
    piston('R.-.5.R.R.-.5.r.', 0.32),
    // Its twin an octave under, a square: the engine.
    { pattern: 'o.o.o.o.o.o.o.o.', wave: 0, duty: 0.5, vol: 0.05, gate: 0.5, fall: 2 },
    anvil('----R-------R-R-', 0.06),
    // The gears: up and down the chord, never a rest.
    {
      ...{ pattern: '0123210301232103', wave: 0, duty: 0.125, vol: 0.048, gate: 0.4, fall: 1 },
      bars: '000000009999999977777777',
    },
    ...organ('02', 0.032).map(c => ({ ...c, bars: '000000000000000099999999' })),
  ],
  kits: [
    { score: 'k.......k...k...', vol: 0.8 },
    // The side drum of a parade: its roll falls into each second bar.
    { score: '....s..s....s.ss' + '....s..s..s.szzz', vol: 0.8 },
    // Steam between the beats.
    { score: '--r---r---r---r-', vol: 0.55 },
    { score: 't'.padEnd(64, '.'), vol: 0.8 },
  ],
};

/** The klaxon: two tones that fall, one bar in two, high and thin: never the climbing tones of VENT. */
const KLAXON = {
  ...{ score: 'y...s...y...s...----------------', wave: 0, duty: 0.125, vol: 0.07 },
  ...{ gate: 0.3, fall: 6, rest: 0.6 },
};

/**
 * CORE: the reactor is bare. Half as fast again, 157.5 bpm, a tone up: the call in eighths over a bass that never
 * stops, a klaxon every other bar; then the call broken and thrown high; the first again under the organ; then the
 * brass drops out and the klaxon stands alone over the engine and the drums. 32 bars, 49 s.
 */
export const CORE: Song = {
  bpm: BPM.core,
  steps: 512,
  changes: 'cFcGEffG' + 'cfBEAfGG' + 'cFcGEffG' + 'ccAAffGG',
  table: CHORDS,
  parts: [
    ...BRASS.map((t, i) => ({
      ...t,
      score:
        'm.mmt...u.t.r.p.r.rrv...w.v.r.t.m.mmt...u.t.r.p.t...o...l...----' +
        'p.ppw...y.w.u.t.u.uut.r.p...r...r.p.r.t.u.t.r.u.t...x...t...----' +
        'y...t...p...t...u...r...m...r...w...r...o...r...t...p...k...p...' +
        'u...p...m...p...r.r.u.r.y...u...x.x.t.o.x...t...x...........----',
      shift: (t.shift ?? 0) + 2,
      gate: 0.35,
      fall: 5,
      rest: 0.55,
      ...(i ? {} : { bend: 1 }),
      bars: '9'.repeat(24) + '0'.repeat(8),
    })),
    { ...KLAXON, shift: 2, bars: '66666666000000006666666699999999' },
    // Alone, its second one, a fourth under, in the bars the first leaves.
    {
      ...KLAXON,
      score: '----------------' + 't...n...t...n...',
      shift: 2,
      bars: '0'.repeat(24) + '9'.repeat(8),
    },
  ],
  comps: [
    piston('RRrRRRrRRRrR5.r.', 0.3),
    { pattern: 'o.o.o.o.o.o.o.o.', wave: 0, duty: 0.5, vol: 0.05, gate: 0.4, fall: 2 },
    anvil('----R--R----R---', 0.055),
    {
      ...{ pattern: '0213021302130213', wave: 0, duty: 0.125, vol: 0.048, gate: 0.3, fall: 1 },
      bars: '9'.repeat(24) + '5'.repeat(8),
    },
    ...organ('02', 0.034).map(c => ({
      ...c,
      bars: '0'.repeat(16) + '9'.repeat(16),
    })),
  ].map(c => ({ ...c, shift: ('shift' in c ? (c.shift ?? 0) : 0) + 2 })),
  kits: [
    { score: 'k.h.s.hkk.h.s.h.'.repeat(7) + 'k.h.s.hks.sszzzz', vol: 0.7 },
    { score: '--r---r---r---r-', vol: 0.5 },
    { score: 't'.padEnd(32, '.'), vol: 0.7 },
  ],
};

/** Into CORE: the plates go, three blows of the anvil, and the gears run up a dominant to the bar line. */
export const CORE_IN: Song = {
  bpm: BPM['core-in'],
  steps: 16,
  parts: [
    { score: 'a...a...a.......', shift: 2, wave: 2, duty: 6, vol: 0.16, gate: 0, fall: 4 },
    ...BRASS.map(t => ({
      ...t,
      score: 'h.h.l.o.r.t.x.x.',
      shift: (t.shift ?? 0) + 2,
      gate: 0.3,
      fall: 3,
      rest: 0.6,
    })),
  ],
  kits: [
    { score: 'k...k...k.zzzzzz', vol: 0.7 },
    { score: 't...t...t.......', vol: 0.7 },
  ],
};
