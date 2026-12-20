// The landing's march (docs/ASSAULT.md): the numbers of landing(), its score and its mix.
import { MUSIC_RATE } from '../../music';

/** Beats a minute: 4/4, a sixteenth is a whole number of samples (MUSIC_RATE * 15 divides by it). */
export const BPM = 126;
/** A sixteenth of the march in samples: whole, and so is the loop. */
export const DRUM = (MUSIC_RATE * 15) / BPM;
/** Bars of the piece: four sections of eight, A A' B A. */
export const BARS = 32;

/**
 * Its chords: the bass's root (MIDI), then the arpeggio's three notes round C5. A minor is the
 * key, Landfall's own; the B section lifts to its relative major, C. e is E major, the dominant.
 */
export const RANKS: Record<string, number[]> = {
  a: [45, 60, 64, 69],
  f: [41, 60, 65, 69],
  g: [43, 62, 67, 71],
  d: [38, 62, 65, 69],
  e: [40, 59, 64, 68],
  c: [48, 60, 64, 67],
};
/** A chord a bar, eight bars a section: the call, the call again, the lift in C, the call home. */
export const CHANGES_MARCH = 'aafgaade' + 'aafgaade' + 'cgafcgfg' + 'aafgaade';

/**
 * The lead, a sixteenth a character (a letter starts a note from C4 at a, '.' holds it, '-'
 * rests), a section a line of eight bars of sixteen. Its motif is a bugle's: a dotted eighth and
 * a sixteenth, up the chord's triad. The B line climbs an octave.
 */
export const BUGLE = [
  'j..jm..mq...m.j.' +
    'j..jm..mq.......' +
    'm..mr..rq..mj...' +
    'o..ot..tr..oh...' +
    'j..jm..mq...t.q.' +
    'q..qm..mj...e...' +
    'o..or..rv.......' +
    'l..lo..ol...----',
  'j..jm..mq...m.j.' +
    'j..jm..mq.......' +
    'm..mr..rq..mj...' +
    'o..ot..tr..oh...' +
    'j..jm..mq...t.q.' +
    'q..qm..mj...e...' +
    'o..or..rv.......' +
    'l..lo..oq.m.l.j.',
  'm..mq..qt...y...' +
    'x..xt..to...t.x.' +
    'v..vq..qm...q.v.' +
    'r..rm..mr...v...' +
    'y..yt..tq..tm.q.' +
    'x..xt..to..tx.o.' +
    'v..vr..rm..rv.r.' +
    't.t.x.x.y.......',
  'j..jm..mq...m.j.' +
    'j..jm..mq.......' +
    'm..mr..rq..mj...' +
    'o..ot..tr..oh...' +
    'j..jm..mq...t.q.' +
    'q..qm..mj...e...' +
    'o..or..rv.......' +
    'l..lo..ol...----',
];
/** Each section's lead: the pulse's duty, its volume and how many echoes follow it. */
export const LEAD_VOICE = [
  { duty: 0.25, vol: 0.2, echoes: 1 },
  { duty: 0.25, vol: 0.2, echoes: 2 },
  { duty: 0.5, vol: 0.2, echoes: 2 },
  { duty: 0.25, vol: 0.2, echoes: 2 },
];
/** The arpeggio's volume in each section, and whether it plays every sixteenth (else the backbeat). */
export const ARP_VOICE = [
  { vol: 0.05, every: false, up: 0 },
  { vol: 0.06, every: true, up: 0 },
  { vol: 0.05, every: true, up: 12 },
  { vol: 0.06, every: true, up: 0 },
];
/** The bass's steps in a bar: R the root, f its fifth, r its octave; the B section walks. */
export const WALK_MARCH = [
  'R.f.R.f.R.f.r.f.',
  'R.f.R.f.R.f.r.f.',
  'R.fRr.fRR.fRr.rf',
  'R.f.R.f.R.f.r.f.',
];

/**
 * A bar of drums (drumRoll() in landing.ts): k kick, s an accented snare, g a ghost note of the
 * roll. P0 and P1 are the march's cadence, P2 a crescendo roll, PB the B section's kick on every
 * beat.
 */
export const CADENCE = {
  p0: 'k.ggs.ggk.ggs.gg',
  p1: 'k.ggs.ggk.ggssgs',
  roll: 'kgsgsgsgsgsgssss',
  lift: 'k.sgk.sgk.sgk.sg',
};
/** The bar of a section that rolls, and the volume of each drum's hit. */
export const ROLL_BAR = 7;
export const DRUM_VOL = { k: 0.55, s: 0.2, g: 0.07 };
/** The distant shell: a low noise thump on the second beat of every second bar. */
export const SHELL = { step: 4, vol: 0.34, decay: 6, pitch: 90 };
