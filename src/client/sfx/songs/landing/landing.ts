import { chip, finish, hz, key } from '../../music';
import { held } from '../score';
import {
  ARP_VOICE,
  BARS,
  BUGLE,
  CADENCE,
  CHANGES_MARCH,
  DRUM,
  DRUM_VOL,
  LEAD_VOICE,
  RANKS,
  ROLL_BAR,
  SHELL,
  WALK_MARCH,
} from './data';

/** The drum `d` of a bar's string at `at` (see CADENCE): the kick falls, the snare is white noise. */
const hit = (mix: Float32Array, at: number, d: string) => {
  if (d == 'k') {
    chip(mix, at, DRUM, j => 150 * 2 ** (-j / 900), 1, 0, DRUM_VOL.k, DRUM);
  } else if (d == 's' || d == 'g') {
    chip(mix, at, 1.25 * DRUM, () => 7000, 2, 1, DRUM_VOL[d], 1.25 * DRUM);
  }
};

/** The bar's cadence: the roll closes each section, the B section lifts, the others march. */
const cadence = (sec: number, bar: number) =>
  bar == ROLL_BAR ? CADENCE.roll : sec == 2 ? CADENCE.lift : CADENCE[sec ? 'p1' : 'p0'];

/** A shell far off: a low rumble of noise that falls, over the second beat of every second bar. */
const shell = (mix: Float32Array, at: number) =>
  chip(
    mix,
    at,
    SHELL.decay * DRUM,
    j => SHELL.pitch * 2 ** (-j / 4000) + 20,
    2,
    1,
    SHELL.vol,
    SHELL.decay * DRUM,
  );

/**
 * The landing's music, 8-bit: thirty-two bars of a march in A minor at 126 bpm, A A' B A. A pulse
 * bugle's dotted motif over a thin pulse's sixteenth arpeggio, a triangle bass walking on roots
 * and fifths, a military snare cadence that rolls to close each section and a far shell every
 * second bar. The B section lifts to C major, wide and an octave up. Mono at MUSIC_RATE,
 * deterministic, its end joining its start.
 */
export const landing = (): Float32Array => {
  const mix = new Float32Array(DRUM * BARS * 16);
  for (let s = 0; s < BARS * 16; s++) {
    const [at, bar, sec, i] = [s * DRUM, s >> 4, s >> 7, s & 15];
    const [root, ...notes] = RANKS[CHANGES_MARCH[bar]];
    const k = held(BUGLE[sec], s & 127);
    if (k) {
      const f = hz(key(BUGLE[sec], s & 127));
      // A short vibrato that comes in over the first eighth, as the moon's.
      const sing = (j: number) => f * (1 + 0.005 * Math.sin(j / 640) * Math.min(1, j / DRUM / 2));
      const v = LEAD_VOICE[sec];
      for (let e = 0; e <= v.echoes; e++) {
        chip(
          mix,
          at + 3 * e * DRUM,
          (k - 0.25) * DRUM,
          sing,
          0,
          v.duty,
          v.vol * 0.4 ** e,
          4 * DRUM,
          0.5,
        );
      }
    }
    const a = ARP_VOICE[sec];
    if (a.every || i & 2) {
      const n = notes[[0, 1, 2, 1][i & 3]] + a.up;
      chip(mix, at, 0.8 * DRUM, () => hz(n), 0, 0.125, a.vol, DRUM, 0.2);
    }
    const w = WALK_MARCH[sec][i];
    if (w != '.') {
      const f = hz(root + (w == 'f' ? 7 : w == 'r' ? 12 : 0));
      chip(mix, at, 1.6 * DRUM, () => f, 1, 0, 0.38, 2 * DRUM, 0.6);
    }
    hit(mix, at, cadence(sec, bar & 7)[i]);
    if (!(bar & 1) && i == SHELL.step) {
      shell(mix, at);
    }
  }
  // No beat to fold in: the whole piece is rendered.
  return finish(mix, new Float32Array(mix.length / 2));
};
