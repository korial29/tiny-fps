// The short themes after a conquest match (the user, 2026-12-16), played once on the screen that
// follows it; the last bar of each is its silent tail. Scores as the maps' (held() in score.ts).
import type { Song } from './tracker';

/**
 * A match won: a fanfare of about 5 s in C major at 150 bpm, three calls rising to a high C held
 * over a rolled chord and a snare roll; then 1.6 s of silence.
 */
export const WON: Song = {
  bpm: 150,
  steps: 64,
  changes: 'cdgccccc',
  per: 8,
  table: {
    c: [36, 60, 64, 67, 72],
    d: [38, 62, 65, 69, 74],
    g: [43, 62, 67, 71, 74],
  },
  parts: [
    {
      score: 'hhhm....jjjo....lllq..o.m.q.t...y...............' + '-'.repeat(16),
      wave: 0,
      duty: 0.25,
      vol: 0.14,
      bend: 1,
      vib: 0.005,
      fall: 12,
      rest: 0.4,
      gate: 0.15,
    },
    {
      score: 'hhhm....jjjo....lllq..o.m.q.t...y...............' + '-'.repeat(16),
      shift: -12,
      wave: 0,
      duty: 0.5,
      vol: 0.07,
      fall: 12,
      rest: 0.4,
      gate: 0.15,
    },
  ],
  comps: [
    { pattern: 'R...r...', wave: 1, vol: 0.36, gate: 0.3, fall: 3, rest: 0.4, bars: '9900' },
    { pattern: 'R' + '.'.repeat(15), wave: 1, vol: 0.36, fall: 14, bars: '0090' },
    { pattern: '01234567', wave: 0, duty: 0.125, vol: 0.05, gate: 0.2, fall: 1, bars: '6690' },
  ],
  kits: [{ score: 'k.s.k.s.k.s.k.s.k.s.k.s.zzzzzzzzk' + '-'.repeat(31), vol: 0.7 }],
};

/**
 * A match lost: about 5 s in A minor at 90 bpm, a lead that falls by semitones to A, slowly
 * wavering, over a falling triangle bass and two timpani; then 1.7 s of silence.
 */
export const LOST: Song = {
  bpm: 90,
  steps: 40,
  parts: [
    {
      score: 'q..p..o..n..m.....l.j.........----------',
      wave: 0,
      duty: 0.5,
      vol: 0.13,
      vib: 0.012,
      fall: 6,
      rest: 0.5,
      echo: 1,
      gap: 2,
    },
    {
      score: 'j.....h.....f.....e.....j.........------',
      shift: -24,
      wave: 1,
      vol: 0.38,
      fall: 8,
      rest: 0.3,
    },
  ],
  kits: [{ score: 't'.padEnd(24, '-') + 't'.padEnd(16, '-'), vol: 0.8 }],
};
