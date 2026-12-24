// The Dictator's fight's four variations and their fills (boss/data.ts), scored as the conquest's
// themes (sfx/conquest/tracker.ts: a letter a note from C4 at a, '.' holds, '-' rests). All
// turn the palace's leitmotif (PALACE in sfx/conquest/ends.ts: D D F# A, D' C#' A) to D minor,
// with its wrong chords made worse: the flat second (E flat), the tritone (G against C sharp, A
// against E flat) and the diminished chord on G sharp. A final boss's, important, epic and
// frightening (the user, 2026-12-19).
import type { Comp, Song } from '../conquest/tracker';
import { BPM } from './data';

/** The chords they share: the root first, then the notes the comps read. */
const CHORDS: Readonly<Record<string, readonly number[]>> = {
  // D minor.
  d: [38, 62, 65, 69, 74],
  // G minor with a C sharp: the tritone on G.
  g: [43, 62, 67, 70, 73],
  // A seventh with a flat ninth, the dominant at its darkest.
  A: [45, 61, 64, 67, 70],
  // E flat major, the Phrygian flat second.
  E: [39, 63, 67, 70, 75],
  // B flat major.
  B: [46, 62, 65, 70, 74],
  // G sharp diminished seventh.
  o: [44, 62, 65, 68, 71],
};

/** An organ, or a choir as a chip can: chord notes held a whole bar, pulses a little out of tune. */
const organ = (notes: string, vol: number) =>
  [...notes].map((n, i) => ({
    pattern: n.padEnd(16, '.'),
    wave: 0,
    duty: 0.25,
    vol,
    cents: (i - 1) * 9,
    gate: 0.5,
    fall: 16,
    rest: 0.7,
  }));

/**
 * His throne (phase 1): slow and grandiose, the calm before the storm, his serenity turned
 * sinister. The leitmotif in D minor at 75 bpm on a brass pulse with an octave twin that beats
 * against it and a triangle two octaves down, over a held organ, a slow dissonant arpeggio, a
 * heartbeat in the bass and a drone. The guards' waves march to a snare under the timpani; at the
 * end of a phrase he laughs, a chromatic fall high up. Sixteen bars, 51 s.
 */
export const THRONE: Song = {
  bpm: BPM.throne,
  steps: 256,
  changes: 'ddgA' + 'EgAA' + 'dEgA' + 'BoEA',
  table: CHORDS,
  parts: [
    ...[
      { wave: 0, duty: 0.5, vol: 0.12, vib: 0.006, bend: 2 },
      { wave: 0, duty: 0.25, vol: 0.055, shift: -12, cents: 22 },
      { wave: 1, vol: 0.14, shift: -24 },
    ].map(t => ({
      ...t,
      score:
        'o.....o.r...v...{.......z...v...w.....v.t...z...v...........----' +
        '|.....{.w...v...t.....r.p...o...n.....o.r...t...v.......u...n...' +
        'o.....r.v...{...|.....{.w.......w.....v.t...n...v.......p...o...' +
        'r.....p.o...n...o.....r.u.......{.....|.w...u...v.....u.o...----',
      fall: 8,
      rest: 0.6,
    })),
    // His laugh, over the held notes of the first and the third phrase.
    {
      score: '-'.repeat(48) + '----|-{-z-y-x---' + '-'.repeat(64),
      wave: 0,
      duty: 0.125,
      vol: 0.06,
      gate: 0.4,
      echo: 2,
      gap: 3,
      decay: 0.45,
    },
  ],
  comps: [
    ...organ('012', 0.03),
    { pattern: '0.1.2.3.4.3.2.1.', wave: 0, duty: 0.125, vol: 0.035, gate: 0.3, fall: 2, echo: 1 },
    { pattern: 'R..R............', wave: 1, vol: 0.4, gate: 0.5, fall: 3, rest: 0.3 },
    { pattern: 'o'.padEnd(16, '.'), wave: 0, duty: 0.5, vol: 0.035, fall: 16, rest: 0.5 },
  ],
  kits: [
    { score: 't'.padEnd(16, '.') + 't.......t.t.t...', vol: 0.75 },
    { score: 'k..ss..sk.ss.szz', vol: 0.5 },
  ],
  wind: 0.02,
  breath: 4,
};

/** The saber's lead and its twin an octave down, out of tune with it. */
const BLADE = [
  { wave: 0, duty: 0.25, vol: 0.11, bend: 1 },
  { wave: 0, duty: 0.5, vol: 0.05, shift: -12, cents: 12 },
];

/**
 * His saber (phase 2): fast, aggressive, relentless. The leitmotif in D minor at 150 bpm, in
 * eighths, then hammered on one note and thrown across the tritone, over a sixteenth arpeggio, a
 * triangle bass in octaves and a driving beat. Its third eight bars drop the tune for octave stabs
 * and a held organ: the duel's clinch. Thirty-two bars, 51 s.
 */
export const SABER: Song = {
  bpm: BPM.saber,
  steps: 512,
  changes: 'dgdA' + 'dEod' + 'dEBo' + 'dodA',
  table: CHORDS,
  parts: BLADE.map(t => ({
    ...t,
    score:
      'o.o.r.v.{...z.v.w.v.t.z.v.......o.o.r.v.|...{.w.v.u.v.w.v...----' +
      '{.{.z.{.|...{.z.{.w.v.t.r...p.o.n.o.r.u.v...p.n.o...........----' +
      'v.v.v.w.v.t.r.t.v.v.v.w.v.|.{.w.r.r.r.t.r.p.o.p.r.r.r.t.r.u.v...' +
      '{...v...|...v...{...v...u...n...o.r.v.{.|.{.w.v.u.v.w.v.u...----',
    gate: 0.4,
    fall: 6,
    rest: 0.5,
    bars: '9999999999999999' + '0000000099999999',
  })),
  comps: [
    { pattern: '0123012301230123', wave: 0, duty: 0.125, vol: 0.04, gate: 0.2, fall: 1 },
    { pattern: 'R.r.R.r.R.r.R.r.', wave: 1, vol: 0.36, gate: 0.3, fall: 2, rest: 0.4 },
    { pattern: 'o.......o.......', wave: 0, duty: 0.5, vol: 0.03, fall: 6, rest: 0.4 },
    ...[
      { pattern: 'R..R..R.R..R..R.', wave: 0, duty: 0.5, vol: 0.08, shift: 12, gate: 0.5, fall: 2 },
      ...organ('13', 0.04),
    ].map(c => ({ ...c, bars: '0000000000000000' + '9999999900000000' })),
  ],
  kits: [
    { score: 'k.h.s.hkk.h.s.h.'.repeat(7) + 'k.s.s.sszzzzzzzz', vol: 0.6 },
    { score: 't'.padEnd(64, '.'), vol: 0.7 },
  ],
};

/** The storm's sections, eight bars each: the hover, the bolts, the eye of the storm, the last volley. */
const [HOVER, BOLTS, EYE, VOLLEY] = [0, 1, 2, 3].map(n =>
  [0, 1, 2, 3].map(k => (k === n ? '9' : '0').repeat(8)).join(''),
);

/**
 * His storm (phase 3; the user, 2026-12-24: he levitates and sends intermittent lightning): suspended,
 * electric, menacing, between the saber and the bunker. In D minor at 157.5 bpm, but the drums count
 * half as fast: it hangs. The hover stretches the leitmotif over a pulse in threes, echoing; the bolts
 * run it up and down the diminished chord, a crack of low noise every other bar; the eye of the storm
 * holds one note a bar over the organ and the timpani while the arpeggio swells back; the last volley
 * is the motif in full on the hammered bass. An arpeggio that jumps like a spark runs through it all,
 * with a short metallic tick of the noise channel. Thirty-two bars, 49 s.
 */
export const STORM: Song = {
  bpm: BPM.storm,
  steps: 512,
  changes: 'ddooEEAA' + 'dogAdEoA' + 'ooEEggAA' + 'dEdoEgoA',
  table: CHORDS,
  parts: BLADE.map((t, i) => ({
    ...t,
    score:
      'o..o..r..v......{.......z...v...u...........r...u..x..{.........' +
      '|......{|..{|...w..t..p.........n..n..q..t......w.......v...----' +
      'o.r.v.{.z...v...u.x.{.~.{...x...t.w.{.|.{...w...n.q.t.w.v...n...' +
      '{.{.z.{.|...{...|.{.w.t.p.t.w.|.{.x.u.r.o.r.u.x.z...}...z...----' +
      'o...............u...............p...............w.......v.......' +
      't...............n.......o.......q...............w.......v.......' +
      'o.o.r.v.{...z.v.|...{.w.t...p...{.{.z.{.~...{...{.x.u.x.{...u...' +
      '|.|.{.|.w...t...w.t.{.w.n...t...o.r.u.x.{.x.{.~.}...z...v...----',
    vib: 0.005,
    gate: 0.4,
    fall: 8,
    rest: 0.55,
    ...(i ? {} : { echo: 2, decay: 0.35 }),
  })),
  comps: [
    // The spark: the chord's notes in no order, thin in the hover, swelling back out of the eye.
    {
      pattern: '0314203413042143',
      wave: 0,
      duty: 0.125,
      vol: 0.045,
      gate: 0.3,
      fall: 1,
      bars: '66666666' + '99999999' + '23344567' + '99999999',
    },
    // The tick of the current: the noise channel's metallic ring, dry and low in the mix.
    {
      pattern: '..R..R....R.....',
      wave: 2,
      duty: 6,
      vol: 0.03,
      shift: 82,
      gate: 0.5,
      fall: 1,
      bars: '99999999' + '99999999' + '00000000' + '99999999',
    },
    { pattern: 'R.....R.....R...', wave: 1, vol: 0.36, gate: 0.4, fall: 5, rest: 0.4, bars: HOVER },
    { pattern: 'R.rR..R.R.rR..r.', wave: 1, vol: 0.37, gate: 0.3, fall: 2, rest: 0.4, bars: BOLTS },
    { pattern: 'R'.padEnd(16, '.'), wave: 1, vol: 0.34, gate: 0.4, fall: 14, rest: 0.5, bars: EYE },
    {
      pattern: 'R.rRR.rRR.rRR.r.',
      wave: 1,
      vol: 0.38,
      gate: 0.3,
      fall: 2,
      rest: 0.4,
      bars: VOLLEY,
    },
    { pattern: 'o.......o.......', wave: 0, duty: 0.5, vol: 0.035, fall: 6, rest: 0.4 },
    // The thunder: the noise clocked low, every other bar of the volleys.
    ...[BOLTS, VOLLEY].map(bars => ({
      pattern: 'R'.padEnd(32, '.'),
      wave: 2,
      duty: 1,
      vol: 0.2,
      shift: 30,
      gate: 0,
      fall: 8,
      bars,
    })),
    ...[HOVER, EYE].flatMap(bars => organ('013', 0.032).map(c => ({ ...c, bars }))),
  ],
  kits: [
    { score: 'k.......h.h.....', vol: 0.55, bars: HOVER },
    { score: 'k.h.h.k.s.h.k.hh', vol: 0.6, bars: BOLTS },
    { score: 't.......t.....t.', vol: 0.6, bars: EYE },
    { score: 'k.hks.hkk.hks.hh', vol: 0.62, bars: VOLLEY },
    { score: '........zzzzzzzz', vol: 0.5, bars: '00000009' },
    { score: 't'.padEnd(64, '.'), vol: 0.7 },
  ],
};

/**
 * His bunker (phase 4): the climax, the most intense and frightening. A half step up, in E flat
 * minor (every line shifted a semitone: a shock), at 175 bpm: the leitmotif hammered in octaves,
 * an air-raid siren wailing across the tritone, a growling low pulse on every beat, a bass in
 * running octaves, an arpeggio of five over the bar's four, the organ, the beat at full tilt and
 * an explosion of noise every other bar. Thirty-two bars, 44 s.
 */
export const BUNKER: Song = {
  bpm: BPM.bunker,
  steps: 512,
  changes: 'dEdAdooA',
  table: CHORDS,
  parts: [
    ...BLADE.map(t => ({
      ...t,
      score:
        'o.o.o.r.v.v.{.z.v...|...{...w...o.o.o.r.v.v.|.{.z...u...n...----' +
        '{.{.{.|.{.w.v.u.v...p...o...n...o.r.u.v.|.{.z.{.v.......--------',
      shift: (t.shift ?? 0) + 1,
      vol: t.vol * 1.1,
      gate: 0.4,
      fall: 5,
      rest: 0.5,
      bars: '9999999999999999' + '0000000099999999',
    })),
    // The siren: a tritone, wailing.
    {
      score: 'v.......|.......',
      shift: 1,
      wave: 0,
      duty: 0.5,
      vol: 0.075,
      vib: 0.05,
      bend: 5,
      gate: 0,
      fall: 8,
      rest: 0.8,
      bars: '0000000099999999' + '9999999900000000',
    },
  ],
  comps: [
    ...(
      [
        { pattern: '0123401234012340', wave: 0, duty: 0.125, vol: 0.04, gate: 0.1, fall: 1 },
        { pattern: 'R.RrR.RrR.RrR.Rr', wave: 1, vol: 0.4, gate: 0.3, fall: 2, rest: 0.3 },
        { pattern: 'o...o...o...o...', wave: 0, duty: 0.5, vol: 0.045, fall: 3, rest: 0.4 },
        // An explosion: the noise clocked low, falling over two beats.
        { pattern: 'R'.padEnd(32, '.'), wave: 2, duty: 1, vol: 0.24, shift: 24, gate: 0, fall: 10 },
        ...organ('02', 0.03),
      ] as Comp[]
    ).map(c => ({ ...c, shift: (c.shift ?? 0) + 1 })),
  ],
  kits: [
    { score: 'k.hhs.hkk.hhs.hh'.repeat(7) + 'k.s.s.s.zzzzzzzz', vol: 0.65 },
    { score: 't.......t.......', vol: 0.7 },
  ],
};

/**
 * Into the saber: a bar at its tempo, the leitmotif's climb made a run up the diminished chord to
 * the flat second, under a snare roll and the timpani. It sounds to its bar line, no gap before
 * the loop, and nothing in it outlasts its bar: no echo, no timpani in its last two sixteenths.
 */
export const SABER_IN: Song = {
  bpm: BPM['saber-in'],
  steps: 16,
  changes: 'd',
  table: CHORDS,
  parts: BLADE.map(t => ({ ...t, score: 'o.r.u.v.{.|.{...', gate: 0.4, fall: 4, rest: 0.5 })),
  comps: [{ pattern: 'R...R...R.R.R...', wave: 1, vol: 0.4, gate: 0.5, fall: 2 }],
  kits: [
    { score: 'zzzzzzzzzzzzzzzz', vol: 0.6 },
    { score: 't...t...t.t.t...', vol: 0.75 },
  ],
};

/**
 * Into the storm: thunder on the bar line, then a spark run up the diminished chord faster and
 * faster to its top, he leaves the ground, over a roll. As the others, it sounds to its bar line and
 * nothing in it outlasts its bar.
 */
export const STORM_IN: Song = {
  bpm: BPM['storm-in'],
  steps: 16,
  changes: 'o',
  table: CHORDS,
  parts: [
    { score: 'a...............', shift: -5, wave: 2, duty: 1, vol: 0.12, gate: 0, fall: 6 },
    ...BLADE.map(t => ({
      ...t,
      vol: 1.5 * t.vol,
      score: 'o...r..u..x.{.~.',
      gate: 0.3,
      fall: 4,
      rest: 0.6,
    })),
  ],
  comps: [{ pattern: '0314203413042143', wave: 0, duty: 0.125, vol: 0.05, gate: 0.2, fall: 1 }],
  kits: [
    { score: 'k...ssssszzzzzzz', vol: 0.65 },
    { score: 't.....t...t.t...', vol: 0.6 },
  ],
};

/**
 * Into the bunker, a half step up: an explosion on the bar line, the siren climbing the
 * diminished chord, a snare roll. Like the saber's, it sounds to its bar line and nothing in it
 * outlasts its bar.
 */
export const BUNKER_IN: Song = {
  bpm: BPM['bunker-in'],
  steps: 16,
  parts: [
    { score: 'a...............', shift: -11, wave: 2, duty: 1, vol: 0.3, gate: 0, fall: 12 },
    {
      score: 'p...s...v...|...',
      shift: 1,
      wave: 0,
      duty: 0.5,
      vol: 0.08,
      vib: 0.05,
      bend: 5,
      fall: 4,
      rest: 0.8,
    },
  ],
  kits: [
    { score: 'k...zzzzzzzzzzzz', vol: 0.6 },
    { score: 't.t.t.t.t.t.t...', vol: 0.7 },
  ],
};
