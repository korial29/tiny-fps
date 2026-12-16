// The three factions' intros (the user, 2026-12-16), 8-bit, each looped under its scene's text.
// Scores as the maps' (held() in score.ts: a letter a note from C4 at a, '.' holds, '-' rests).
import type { Song } from './tracker';

/**
 * Terran: martial, in D mixolydian (its C natural) at 105 bpm, sixteen bars. A brass call on a
 * pulse that slides up into each note, doubled an octave down; a marching triangle bass, snare
 * rolls each fourth bar, a quiet arpeggio in from the third bar.
 */
/** Terran's brass call, from D4, a section of four bars a line. */
const CALL =
  'c..cc...j.....j.h..ge...g.......h..hh...e...m...j...........----' +
  'c..cc...j.....j.m..lj...h...e...o.....l.h...l...j...........----' +
  'l..mo...o...l...m..lj...h.......g..hj...j...o...m...j...g.......' +
  'q.....o.m...h...m..oq...t.......q..qn...j...q...n...........----';

export const TERRAN: Song = {
  bpm: 105,
  steps: 256,
  changes: 'DDCD' + 'DCGD' + 'GGDD' + 'CCAA',
  table: {
    D: [38, 62, 66, 69, 74],
    C: [36, 60, 64, 67, 72],
    G: [43, 62, 67, 71, 74],
    A: [45, 61, 64, 69, 73],
  },
  parts: [
    {
      score: CALL,
      shift: 12,
      wave: 0,
      duty: 0.25,
      vol: 0.13,
      bend: 1,
      vib: 0.004,
      fall: 8,
      rest: 0.6,
    },
    {
      score: CALL,
      wave: 0,
      duty: 0.5,
      vol: 0.07,
      bend: 1,
      fall: 8,
      rest: 0.5,
    },
  ],
  comps: [
    { pattern: 'R...5...R...5.r.', wave: 1, vol: 0.36, gate: 0.5, fall: 3, rest: 0.4 },
    {
      pattern: '0-1-2-3-2-1-2-3-',
      wave: 0,
      duty: 0.125,
      vol: 0.05,
      gate: 0.2,
      fall: 1,
      bars: '0066666666669999',
    },
  ],
  kits: [
    { score: 'k...s.ssk...s.s.'.repeat(3) + 'k.s.s.s.zzzzzzzz', vol: 0.8 },
    { score: '..h...h...h...h.', vol: 0.6, bars: '0099999999999999' },
  ],
};

/**
 * Hyōkō: calm and deadly, on the in scale of E (E F A B C) at 75 bpm, twelve bars. A sparse pulse
 * that echoes as across a valley, a triangle drone, a plucked chord now and then, a wind of soft
 * noise and a far drum each two bars.
 */
export const HYOKO: Song = {
  bpm: 75,
  steps: 192,
  changes: 'eafeab',
  per: 32,
  table: {
    e: [40, 64, 71, 76],
    a: [45, 64, 69, 72],
    f: [41, 65, 69, 72],
    b: [35, 65, 71, 76],
  },
  parts: [
    {
      score:
        '----q...l.......j.....l.m.......--------q.r.q...m...........----' +
        'j...l...q.......r.....q.m.......l...............--------j...m...' +
        'l.....j.f.......e...........--------r...q...l...q...........----',
      wave: 0,
      duty: 0.25,
      vol: 0.13,
      echo: 3,
      gap: 3,
      decay: 0.45,
      vib: 0.006,
      fall: 10,
      rest: 0.3,
    },
  ],
  comps: [
    {
      pattern: 'R.......................5.......',
      wave: 1,
      vol: 0.3,
      gate: 1,
      fall: 24,
      rest: 0.5,
    },
    {
      pattern: '0.....1.....2...........1.......',
      wave: 0,
      duty: 0.125,
      vol: 0.05,
      gate: 2,
      fall: 2,
      echo: 2,
      gap: 3,
    },
  ],
  kits: [
    { score: 't' + '.'.repeat(31), vol: 0.5 },
    { score: '........h.......', vol: 0.4 },
  ],
  wind: 0.03,
  breath: 4,
};

/**
 * Krigare: tribal and menacing, in E phrygian (its F) at 98 bpm, sixteen bars. A low riff on a
 * wide pulse over triangle toms that drop, noise kicks and shakers; at the ninth bar a chant on a
 * thinner pulse with an echo, over a B major that leads home.
 */
export const KRIGARE: Song = {
  bpm: 98,
  steps: 256,
  parts: [
    {
      score:
        'e.-eh.e.f..ec.e.e.-eh.e.f..ec.e.f.-fj.f.h..fe...e.-eh.e.f..ec.e.' +
        'e.-eh.e.f..ec.e.e.-eh.e.f..ec.e.h.-hl.h.j.h.f...f.-fj.f.h..fe...' +
        'm.-ml.h.e...h...m.-ml.h.e...h...l.-lp.l.m..lj.h.l.-lp.l.m..lj.h.' +
        'e.-eh.e.f..ec.e.e.-eh.e.f..ec.e.f.-fj.f.h..fe...e.-eh.e.f..ec.e.',
      shift: -12,
      wave: 0,
      duty: 0.5,
      vol: 0.12,
      gate: 0.4,
      fall: 2,
      rest: 0.5,
    },
    {
      score:
        '-'.repeat(128) +
        'q.......t...q...o.......m.......p.......s...p...l...............' +
        'q...q...r...t...r.......q.......r...t...v...t...q...........----',
      wave: 0,
      duty: 0.25,
      vol: 0.12,
      echo: 2,
      gap: 3,
      vib: 0.006,
      fall: 8,
      rest: 0.6,
    },
    // The toms: the triangle two octaves down, each falling to its pitch.
    {
      score: 'e..e..l.e.e.l.l.',
      shift: -24,
      wave: 1,
      vol: 0.4,
      drop: 0.6,
      gate: 0.2,
      fall: 1.5,
      bars: '6999999999999999',
    },
  ],
  kits: [
    {
      score: 'k..k..k.s...k.s.'.repeat(7) + 'k..k..k.s.s.zzzz',
      vol: 0.75,
      bars: '0999999999999999',
    },
    { score: 'h.hh.hh.h.hh.hhh', vol: 0.5 },
  ],
};
