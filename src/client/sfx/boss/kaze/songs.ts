// Kazehime's rite (docs/KAZEHIME.md; the user, 2026-12-25: "their goddess of the wind, summoned"), scored as the
// other bosses' and played by the same tracker. A Japanese scale on B with its two half steps (B C E F sharp G), and one
// theme: F sharp, G, F sharp, then down, E, C, B, a sigh at the end of each breath. A flute, plucked strings,
// temple bells and one low drum: no brass, no march, no horn, no organ; those are the other three's.
import type { Comp, Part, Song, Tone } from '../../conquest/tracker';
import { BPM } from '../data';

/** The chords, open, no third that tells major from minor: the root first, then the notes the comps read. */
const CHORDS: Readonly<Record<string, readonly number[]>> = {
  b: [35, 59, 66, 71, 78],
  C: [36, 60, 64, 71, 76],
  e: [40, 64, 67, 71, 76],
  // F sharp with the flat second over it: the scale's shadow.
  f: [42, 59, 66, 67, 71],
};

/** A bamboo flute: a soft pulse that slides up into its note and wavers, a triangle under it, its breath an echo. */
const FLUTE: readonly Tone[] = [
  { wave: 0, duty: 0.5, vol: 0.1, bend: 2, vib: 0.009 },
  { wave: 1, vol: 0.14, bend: 1, vib: 0.006 },
];
/** Strings plucked: a thin pulse gone at once. */
const pluck = (pattern: string, vol: number, bars?: string): Comp => ({
  ...{ pattern, wave: 0, duty: 0.125, vol, gate: 0.1, fall: 2.5, rest: 0.12 },
  ...(bars ? { bars } : {}),
});
/** A temple bell: a triangle that rings, its odd partial over it, out of its scale as bronze is. */
const bells = (score: string, vol: number, bars?: string): Part[] =>
  [
    { wave: 1, vol, shift: 0 },
    { wave: 0, duty: 0.125, vol: vol * 0.16, shift: 17, cents: 24 },
  ].map(t => ({ ...t, score, fall: 14, rest: 0, gate: 0, ...(bars ? { bars } : {}) }));
/** The great drum, tuned: its skin falls into the root. */
const taiko = (pattern: string, vol: number): Comp => ({
  ...{ pattern, wave: 1, vol, bend: -7, gate: 0.1, fall: 3.5 },
});

/**
 * RITE, SUMMONING: 73.5 bpm, the slowest of the bosses'. The flute alone over a bowl, a drum and the wind, long
 * silences in it; the strings come in under its answer; then a fifth up, the strings run, and down again to the
 * bowl. 16 bars, 52 s.
 */
export const RITE: Song = {
  bpm: BPM.rite,
  steps: 256,
  changes: 'bCbbeCffbCCbeefb',
  table: CHORDS,
  parts: [
    ...FLUTE.map((t, i) => ({
      ...t,
      score:
        's.......t...s...q.......m.......l...........--------l.m.q...s...' +
        'x.......y...x...t.......s...q...s...........--------q.s.t.s.q.m.' +
        'x...y.x.s.......t...s.q.m.......q...m.l.h.......l...........----' +
        'x.......}...y...x.......t...s...q...s...m.......l...........----',
      fall: 12,
      rest: 0.55,
      gate: 0.4,
      ...(i ? {} : { echo: 2, gap: 3, decay: 0.32 }),
    })),
    // The bowl on each second bar; two small bells answer it.
    ...bells('l...............................', 0.13),
    ...bells('--------x.......--------s...}...', 0.08),
  ],
  comps: [
    // The drone: root and fifth, the bar long.
    ...['R', '5'].map((n, i) => ({
      ...{ pattern: n.padEnd(16, '.'), wave: i ? 0 : 1, duty: 0.25, vol: i ? 0.022 : 0.17 },
      ...{ fall: 16, rest: 0.6, gate: 0.2 },
    })),
    { ...pluck('0-1-2---3-2-----', 0.1, '0000777799999977'), echo: 1, gap: 3, decay: 0.35 },
    pluck('0123321001233210', 0.055, '0000000099999900'),
    taiko('R-----R---------', 0.34),
  ],
  kits: [
    { score: 'k...............', vol: 0.55 },
    { score: '--------------rr', vol: 0.7 },
    // Wood clapped, closer and closer, into each eighth bar.
    { score: '-'.repeat(112) + 'h---h--h--h-h-hh', vol: 2.5 },
  ],
  wind: 0.032,
  breath: 4,
};

/**
 * EYE, the eye of the cyclone: 165.375 bpm. The rite's theme torn: its notes repeated, cut off, thrown an octave up,
 * holes where the drum alone is left; strings that never stop, turning by threes against the bar's four. Then the
 * wind drops: the theme whole, far off, over the drum and a cracked bowl; and it falls back on them. 32 bars, 46 s.
 */
export const EYE: Song = {
  bpm: BPM.eye,
  steps: 512,
  changes: 'bbCbeCfb' + 'eeCbeCff' + 'bbCbeCfb' + 'bCbbeCff',
  table: CHORDS,
  parts: [
    ...[
      { wave: 0, duty: 0.25, vol: 0.12, bend: 1 },
      { wave: 0, duty: 0.125, vol: 0.05, cents: 14 },
      { wave: 1, vol: 0.12, shift: -12 },
    ].map(t => ({
      ...t,
      score:
        's.ss--t.s.------s.s.t.s.q.m.l...q.qq--m.l.------x...y.x.----t.s.' +
        't.tt--s.q.------t.t.s.q.m...q...s.s.t.t.x.x.y.y.x...------l.m.q.' +
        'x--x--y.x...s...x--x--}.y...x...t--t--s.q...m...l.m.q.s.t...----' +
        'q--q--s.t...x...y...x...t...s...s.s.g.g.t.t.h.h.s.x.s.x.y...----' +
        's.ss--t.s.------s.s.t.s.q.m.l...q.qq--m.l.------x...y.x.----t.s.' +
        't.tt--s.q.------}.}.y.x.t...x...y.x.t.s.x.t.s.q.l...------------' +
        '-'.repeat(128),
      gate: 0.35,
      fall: 5,
      rest: 0.5,
      bars: '9'.repeat(24) + '0'.repeat(8),
    })),
    // The rite's own flute, whole, in the drop.
    ...FLUTE.map((t, i) => ({
      ...t,
      score:
        '-'.repeat(384) +
        's.......t...s...q.......m.......l...............----l...m...q...' +
        'x.......y...x...t.......s...q...s...s...t...t...x.x.x.x.y.y.}.}.',
      fall: 12,
      rest: 0.6,
      gate: 0.4,
      ...(i ? {} : { echo: 2, gap: 3, decay: 0.3 }),
    })),
    ...bells('l...............................m...............................', 0.12),
  ],
  comps: [
    // The bass: a gallop with a stumble in it.
    {
      ...{ pattern: 'R.RrR-R.RrR.--5.', wave: 1, vol: 0.24, gate: 0.35, fall: 4, rest: 0.6 },
      bars: '9'.repeat(24) + '0000' + '5679',
    },
    // The strings, by threes against the bar's four, put right in its last beat.
    pluck('0120120120120123'.repeat(3) + '3213213213213210', 0.08, '9'.repeat(24) + '44445679'),
    pluck('3-3-3---3-3-----', 0.07, '0'.repeat(8) + '9'.repeat(16) + '0'.repeat(8)),
    taiko('R--R--R---R-R---', 0.22),
  ],
  kits: [
    // Every eighth bar the drums are gone but for a roll.
    {
      score: 'k--ks--kk-k-s-s-'.repeat(7) + 'k-----------zzzz',
      vol: 0.65,
      bars: '9'.repeat(24) + '00000579',
    },
    { score: 'h-hhh-hhh-hhh-hh', vol: 1, bars: '9'.repeat(24) + '00004567' },
    { score: '----r-------r-rr', vol: 0.7 },
  ],
  wind: 0.03,
  breath: 2,
};

/** Into the EYE: her bowl cracks, the strings run up the scale, the drum rolls to the bar line. */
export const EYE_IN: Song = {
  bpm: BPM['eye-in'],
  steps: 16,
  parts: [
    { score: 'l...............', wave: 1, vol: 0.2, gate: 0, fall: 14 },
    { score: 'm...............', wave: 0, duty: 0.125, vol: 0.06, gate: 0, fall: 14, shift: 12 },
    ...[0, 12].map(shift => ({
      ...{ score: 'a.e.g.h.lmqstxy}', wave: 0, duty: 0.125, vol: 0.1, shift },
      ...{ gate: 0.2, fall: 3, rest: 0.5 },
    })),
  ],
  kits: [
    { score: 'k...k...k.k.zzzz', vol: 0.7 },
    { score: 't.....t.........', vol: 0.7 },
  ],
};
