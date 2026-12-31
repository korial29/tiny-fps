// Space folded by a clean machine, rendered: tones that never stand still, air through a comb that sweeps, grains of light that
// glide. Sums only, no shaper anywhere: next to no harmonic that is not written in the data, 0.3 % by the glue (the user,
// 2026-12-31: "less saturated, more science fiction"). What it sounds like is vanish.ts's. No DOM, no Web Audio.
import { level } from '../../air';
import { bandpass } from '../../bandpass';
import { glued } from '../../glue';
import { RATE, mulberry } from '../../synth';
import { most, reader, samples } from '../current';
import type { Curve } from '../current';

/** How a level beats: `hz` times a second, down to `1 - depth` of it between two beats. */
interface Pulse {
  hz: Curve;
  depth: number;
}
/** A tone: `parts` its harmonics' strengths; a twin `apart` (a share) off it moves within it. */
export interface Tone {
  hz: Curve;
  vol: Curve;
  parts: readonly number[];
  apart?: number;
  pulse?: Pulse;
}
/** Noise round `band`, added to itself `comb` ms late: the notches sweep as that changes, and nothing is fed back, so it cannot ring. */
export interface Wash {
  band: Curve;
  q: number;
  vol: Curve;
  comb: Curve;
  pulse?: Pulse;
}
/** Grains: `rate` a second, each a soft blip of `secs` round `hz`, `spread` octaves off it at most, gliding `glide` octaves; `back`, it swells and stops as one played backwards. */
export interface Grains {
  rate: Curve;
  hz: Curve;
  spread: number;
  secs: number;
  glide: number;
  vol: Curve;
  back?: boolean;
}
export interface Fold {
  tones?: readonly Tone[];
  washes?: readonly Wash[];
  grains?: readonly Grains[];
  /** As in Current: its quieter parts brought up to its loudest, by a slow gain. */
  glue: number;
}

const TAU = 2 * Math.PI;

/** The level of `pulse`, asked for sample after sample: 1 without one. */
const beating = (pulse?: Pulse) => {
  if (!pulse) {
    return () => 1;
  }
  const hz = reader(pulse.hz, true);
  let turn = 0;
  return (t: number) => {
    turn += hz(t) / RATE;
    return 1 - pulse.depth * (0.5 + 0.5 * Math.cos(TAU * turn));
  };
};

const toned = ({ hz, vol, parts, apart = 0, pulse }: Tone): Float32Array => {
  const out = samples(vol);
  const [pitch, loud, beat] = [reader(hz, true), reader(vol), beating(pulse)];
  const all = parts.reduce((a, b) => a + b);
  let [a, b] = [0, 0];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const step = pitch(t) / RATE;
    a += step;
    b += step * (1 + apart);
    let x = 0;
    for (let k = 0; k < parts.length; k++) {
      const h = TAU * (k + 1);
      x += parts[k] * (apart ? 0.6 * Math.sin(h * a) + 0.4 * Math.sin(h * b) : Math.sin(h * a));
    }
    out[i] = (loud(t) * beat(t) * x) / all;
  }
  return out;
};

const washed = ({ band, q, vol, comb, pulse }: Wash, seed: number): Float32Array => {
  const rand = mulberry(seed);
  const out = samples(vol);
  const [place, loud, late, beat] = [reader(band, true), reader(vol), reader(comb), beating(pulse)];
  const [one, two] = [bandpass(RATE), bandpass(RATE)];
  const air = out.map((_, i) => {
    const hz = place(i / RATE);
    return two(one(rand(), hz, q), hz, q);
  });
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    // Between two samples: the comb slides, it does not step.
    const at = i - (late(t) * RATE) / 1000;
    const k = Math.floor(at);
    const then = k < 0 ? 0 : air[k] + (at - k) * (air[k + 1] - air[k]);
    out[i] = loud(t) * beat(t) * (air[i] + 0.8 * then);
  }
  return level(out, most(vol));
};

const strewn = ({ rate, hz, spread, secs, glide, vol, back }: Grains, seed: number) => {
  const rand = mulberry(seed);
  const out = samples(vol);
  const [often, place, loud] = [reader(rate), reader(hz, true), reader(vol)];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    if ((rand() + 1) / 2 >= often(t) / RATE) {
      continue;
    }
    const long = Math.round(secs * (1 + 0.5 * rand()) * RATE);
    const own = loud(t) * (0.35 + 0.65 * Math.abs(rand()));
    const from = place(t) * 2 ** (spread * rand());
    let turn = 0;
    for (let k = 0; k < long && i + k < out.length; k++) {
      const u = k / long;
      turn += (from * 2 ** (glide * u)) / RATE;
      // Slow on one side, quick on the other, nothing at both ends.
      const v = back ? 1 - u : u;
      out[i + k] += own * Math.min(1, v / 0.12) * (1 - v) ** 2 * Math.sin(TAU * turn);
    }
  }
  return level(out, most(vol));
};

/** Renders `f` as mono samples, its loudest at `peak`; `seed` its noise and its grains. */
export const fold = (
  { tones = [], washes = [], grains = [], glue }: Fold,
  seed: number,
  peak: number,
): Float32Array => {
  const parts = [
    ...tones.map(toned),
    ...washes.map((w, i) => washed(w, seed * 17 + i)),
    ...grains.map((g, i) => strewn(g, seed * 23 + i)),
  ];
  const out = new Float32Array(Math.max(...parts.map(p => p.length)));
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) {
      out[i] += p[i];
    }
  }
  return level(glued(level(out, 1), glue), peak);
};
