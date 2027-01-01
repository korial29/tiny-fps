// The Jarl's war theme (docs/JARL.md; the user, 2026-12-25: "a very tall and murderous chief"), scored
// as the Dictator's (../songs.ts) and played by the same tracker. Its motif is a war horn's: E, E, up
// to the fifth, then down through the tritone (B flat, A, G), bare fifths and the flat second (F)
// under it, never the palace's leitmotif. Tribal drums carry it: tuned toms (a triangle that falls
// into its note), bones clacked on the noise channel.
import type { Comp, Song } from '../../conquest/tracker';
import { BPM } from '../data';
import { organ } from '../organ';

/** The chords: the root first, then the notes the comps read. */
const CHORDS: Readonly<Record<string, readonly number[]>> = {
  // E minor.
  e: [40, 64, 67, 71, 76],
  // F major, the flat second.
  F: [41, 65, 69, 72, 77],
  // G minor.
  g: [43, 62, 67, 70, 74],
  // C major.
  c: [36, 60, 64, 67, 72],
  // E diminished: the tritone on E.
  o: [40, 64, 67, 70, 76],
};

/** The war horn: a brass pulse that slides up to its note, a twin that beats against it, a triangle an octave under. */
const HORN = [
  { wave: 0, duty: 0.5, vol: 0.12, bend: 3, vib: 0.006 },
  { wave: 0, duty: 0.25, vol: 0.06, bend: 3, cents: 17 },
  { wave: 1, vol: 0.13, shift: -12 },
];

/** A tuned tom: the note's fall into its pitch, `down` semitones, is the skin's. */
const tom = (pattern: string, vol: number, down = 9): Comp => ({
  ...{ pattern, wave: 1, vol, bend: -down },
  ...{ gate: 0.1, fall: 2.5 },
});

/** Bones and shields clacked: the noise channel's metallic ring, short. */
const bones = (pattern: string, vol: number): Comp => ({
  ...{ pattern, wave: 2, duty: 6, vol },
  ...{ shift: 74, gate: 0.6, fall: 0.8 },
});

/**
 * HUNT: he stalks with the great axe. Heavy, at 94.5 bpm: the horn low and alone over a drone and the
 * toms in threes, silences in it; then an octave up, answered by its own echo, an arpeggio closing in;
 * then on him, the motif hammered over a held organ. Twenty-four bars, 61 s.
 */
export const HUNT: Song = {
  bpm: BPM.hunt,
  steps: 384,
  changes: 'eeeoeeFo' + 'eogocgFF' + 'eegFcgoF',
  table: CHORDS,
  parts: HORN.map((t, i) => ({
    ...t,
    score:
      'e.....e.l...............k...j...h...........e...........--------' +
      'e.....e.o...............m...l...k.......j...f...e...........----' +
      'q.....q.x...........w...v...t...t.....t.{...........x...w...t...' +
      't.....t.y...........x...w...t...r.....r.y...x...r...q...p...l...' +
      'q.q...q.x...w...x.......{...x...t.t...t.{...w...r.r...r.y...x...' +
      'y.......x...t...w.......v...t...w...v...t...q...r...........----',
    fall: 10,
    rest: 0.6,
    ...(i ? {} : { echo: 2, gap: 3, decay: 0.35 }),
  })),
  comps: [
    // The drone: bare fifths.
    ...['R', '5'].map((n, i) => ({
      ...{ pattern: n.padEnd(16, '.'), wave: 0, duty: i ? 0.25 : 0.5, vol: 0.045 - 0.015 * i },
      ...{ fall: 16, rest: 0.6, gate: 0.2, cents: 6 * i },
    })),
    tom('R..R..r.R..5r.5.', 0.36),
    { ...tom('r-----r---r-r-rr', 0.17, 14), shift: 7, bars: '000900090009000999999999' },
    bones('--R---R-----R-R-', 0.045),
    {
      ...{ pattern: '0-1-2-3-2-1-0-2-', wave: 0, duty: 0.125, vol: 0.045, gate: 0.4, fall: 1 },
      ...{ echo: 1, bars: '000000005566778899999999' },
    },
    ...organ('02', 0.03).map(c => ({ ...c, bars: '000000000000000099999999' })),
  ],
  kits: [
    { score: 'k.....k...k.....', vol: 0.75 },
    { score: '........s.......', vol: 0.6, bars: '000000009999999999999999' },
    { score: 'r...r...r...r.rr', vol: 0.8, bars: '9000900090009000' + '90909099' },
    { score: 't'.padEnd(32, '.'), vol: 0.75 },
  ],
  wind: 0.02,
  breath: 4,
};

/**
 * Into the hunt, the last bar of his cinematic (boss/intro/beats.ts; the user, 2027-01-01): the horn's low call as he has seen
 * enough, nothing while he winds his arm and barks, then the fifth struck as it is thrown out (its tenth sixteenth), and the toms
 * that run into his theme. It sounds to its bar line and nothing in it outlasts its bar.
 */
export const HUNT_IN: Song = {
  bpm: BPM['hunt-in'],
  steps: 16,
  parts: HORN.map(t => ({
    ...t,
    score: 'e.....----l..ooq',
    gate: 0.2,
    fall: 7,
    rest: 0.4,
  })),
  comps: [],
  kits: [
    { score: 't.........t.t.k.', vol: 0.8 },
    { score: '------------szzz', vol: 0.4 },
  ],
};

/**
 * RAGE: the axe is broken, the claws are out. Twice as fast, 189 bpm, a minor third up: the motif run in
 * eighths, then hammered on one note and thrown up through the tritone, over a gallop, toms that never stop
 * and an arpeggio of three against the bar's four; the first eight bars again under the organ; then the
 * horns drop out and the pack howls over the drums alone, and it falls back on him. Thirty-two bars, 41 s.
 */
export const RAGE: Song = {
  bpm: BPM.rage,
  steps: 512,
  changes: 'eoeFggcoeeFFggoo',
  table: CHORDS,
  parts: [
    ...HORN.map((t, i) => ({
      ...t,
      score:
        'q.q.x.x.w.v.t.q.q.q.x.x.{...w...q.q.x.x.w.v.t.q.r...x...w...----' +
        't.t.{.{.|.{.w.t.t.t.{.{.|...{...y.y.x.x.w.w.v.v.w.w.w.w.x...----' +
        'q.qqq.qqw...q...q.qqq.qqx...q...r.rrr.rry...r...r.rrr.rrx...w...' +
        't.ttt.tt{...t...t.ttt.tt|...{...w.www.ww}...|...}.}.|.|.{.{.x.x.',
      shift: (t.shift ?? 0) + 3,
      vib: 0,
      bend: i ? 0 : 1,
      gate: 0.35,
      fall: 5,
      rest: 0.5,
      bars: '999999999999999999999999' + '00000000',
    })),
    // The pack's howl over the drums: up from under the note, wavering, falling back.
    {
      score: 'e...l...........k.......h.......e...o...........l.......k.......',
      shift: 15,
      wave: 0,
      duty: 0.5,
      vol: 0.075,
      bend: 7,
      vib: 0.02,
      gate: 0,
      fall: 10,
      rest: 0.6,
      echo: 1,
      gap: 4,
      bars: '000000000000000000000000' + '99999999',
    },
  ],
  comps: [
    // The gallop.
    { pattern: 'R.RRR.RRR.RRR.rr', wave: 1, vol: 0.34, gate: 0.3, fall: 1.5, rest: 0.4 },
    { pattern: 'o...o...o...o...', wave: 0, duty: 0.5, vol: 0.045, fall: 3, rest: 0.4 },
    { ...tom('r--r--r-r--r--rr', 0.2, 14), shift: 7 },
    {
      ...tom('--5--5----5--5--', 0.2, 12),
      shift: 12,
      bars: '00000000' + '999999999999999999999999',
    },
    bones('--R---R---R---RR', 0.05),
    {
      pattern: '0120120120120120',
      wave: 0,
      duty: 0.125,
      vol: 0.04,
      gate: 0.2,
      fall: 1,
      bars: '9'.repeat(24) + '0'.repeat(8),
    },
    ...organ('02', 0.035).map(c => ({
      ...c,
      bars: '0'.repeat(16) + '9'.repeat(8) + '0'.repeat(8),
    })),
  ].map(c => ({ ...c, shift: ('shift' in c ? (c.shift ?? 0) : 0) + 3 })),
  kits: [
    {
      score: 'k.k.s.k.k.k.s.k.'.repeat(7) + 'k.k.s.s.szszzzzz',
      vol: 0.62,
      bars: '9'.repeat(24) + '0'.repeat(8),
    },
    { score: 'k..k..k.k..k..k.', vol: 0.75, bars: '0'.repeat(24) + '9'.repeat(8) },
    { score: 'zzzzzzzzzzzzzzzz', vol: 0.5, bars: '0'.repeat(31) + '9' },
    { score: 't.......t.......', vol: 0.65 },
  ],
};

/**
 * Into the rage: the axe cracks, twice, and the horn climbs the diminished chord under a roll. As the
 * Dictator's fills, it sounds to its bar line and nothing in it outlasts its bar.
 */
export const RAGE_IN: Song = {
  bpm: BPM['rage-in'],
  steps: 16,
  parts: [
    { score: 'a.....a.........', shift: -8, wave: 2, duty: 1, vol: 0.24, gate: 0, fall: 5 },
    ...HORN.map(t => ({
      ...t,
      score: 'e...h..k..q.t.w.',
      shift: (t.shift ?? 0) + 3,
      gate: 0.3,
      fall: 4,
      rest: 0.6,
    })),
  ],
  kits: [
    { score: 'k.k.k.zzzzzzzzzz', vol: 0.6 },
    { score: 't..t..t..t.t....', vol: 0.75 },
  ],
};
