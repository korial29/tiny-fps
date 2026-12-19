// The crowd round the Dictator's arena, synthesised at load in the boss chunk (dictator.ts), on
// the console chip as the music (chip() in music.ts): its noise clocked low for the hum of the
// stands, short pulse syllables at voices' pitches for their babble, the noise swelling for a
// roar, rising pulse glides for the whistles and short bright noise bursts for the claps.
import { chip, finish, MUSIC_RATE } from '../music';
import { CROWD_SECONDS } from './data';
import type { CrowdId } from './data';

/** A deterministic random series in [0, 1) from `seed`: the same crowd every load. */
const series = (seed: number) => () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;

/** `n` voices' syllables over `mix`, from `from` to `to` samples, pitch `lo` to `hi` Hz, at `vol`. */
const babble = (
  mix: Float32Array,
  rnd: () => number,
  n: number,
  [from, to]: number[],
  [lo, hi]: number[],
  vol: number,
) => {
  for (let i = 0; i < n; i++) {
    const len = Math.round(MUSIC_RATE * (0.06 + 0.14 * rnd()));
    const f = lo + (hi - lo) * rnd();
    const at = Math.round(from + (to - from) * rnd());
    chip(mix, at, len, j => f * (1 + 0.12 * Math.sin(j / 260)), 0, 0.2 + 0.3 * rnd(), vol, len);
  }
};

/** `n` whistles rising over `mix`'s first `span` samples, each 0.35 s up an octave. */
const whistles = (mix: Float32Array, rnd: () => number, n: number, span: number, vol: number) => {
  const len = Math.round(MUSIC_RATE * 0.35);
  for (let i = 0; i < n; i++) {
    const f = 1300 + 600 * rnd();
    chip(mix, Math.round(span * rnd()), len, j => f * (1 + j / len), 0, 0.5, vol, len, 0.3);
  }
};

/** `n` claps, each a bright burst of noise 20 ms long, over `mix`'s first `span` samples. */
const claps = (mix: Float32Array, rnd: () => number, n: number, span: number, vol: number) => {
  const len = Math.round(MUSIC_RATE * 0.02);
  for (let i = 0; i < n; i++) {
    chip(mix, Math.round(span * rnd()), len, () => 9000, 2, 1, vol * (0.5 + 0.5 * rnd()), len);
  }
};

/** The noise of a crowd shouting: up in `rise` s, held, down to nothing by the end. */
const shout = (mix: Float32Array, rise: number, clock: number, vol: number) => {
  const n = mix.length;
  const air = new Float32Array(n);
  chip(air, 0, n, j => clock * (0.8 + 0.4 * Math.min(1, j / (rise * MUSIC_RATE))), 2, 1, 1, n, 1);
  for (let j = 0; j < n; j++) {
    const up = Math.min(1, j / (rise * MUSIC_RATE));
    mix[j] += vol * air[j] * up * (1 - j / n) ** 1.5;
  }
};

/** The crowd sound `id` as mono samples at MUSIC_RATE, peaking at the music's 0.26, deterministic. */
export const crowd = (id: CrowdId): Float32Array => {
  const n = Math.round((CROWD_SECONDS[id] * MUSIC_RATE) / 2) * 2;
  const mix = new Float32Array(n);
  const rnd = series(id.length * 7919 + id.charCodeAt(0));
  if (id == 'murmur') {
    // The stands' hum, swelling twice a loop, and a babble all over it: it joins at the loop.
    const hum = new Float32Array(n);
    chip(hum, 0, n, j => 700 + 300 * Math.sin((4 * Math.PI * j) / n), 2, 1, 1, n, 1);
    for (let j = 0; j < n; j++) {
      mix[j] = 0.35 * hum[j] * (0.75 + 0.25 * Math.sin((4 * Math.PI * j) / n));
    }
    babble(mix, rnd, 220, [0, n], [130, 330], 0.05);
  } else {
    const big = id == 'win' ? 1 : id == 'roar' ? 0.7 : 0.4;
    shout(mix, id == 'jeer' ? 0.25 : 0.12, id == 'jeer' ? 900 : 1500, 0.5);
    babble(
      mix,
      rnd,
      Math.round(120 * big),
      [0, 0.6 * n],
      id == 'jeer' ? [110, 220] : [200, 420],
      0.06,
    );
    if (id != 'jeer') {
      whistles(mix, rnd, Math.round(8 * big), n / 2, 0.08);
      claps(mix, rnd, Math.round(90 * big), 0.8 * n, 0.25);
    }
  }
  return finish(mix, new Float32Array(n / 2));
};
