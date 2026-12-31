// A current that arcs, rendered: what the katana's forge has not (katana/forge.ts), a rough buzz whose every period is another
// and sparks thrown one by one. No pure tone nor beating pair in it: torn, not sung. No DOM, no Web Audio.
import { level } from '../air';
import { bandpass } from '../bandpass';
import { forge } from '../katana/forge';
import type { Blow } from '../katana/forge';
import { RATE, mulberry } from '../synth';

/** What a number goes through: [seconds, value], in order, held past its ends. */
export type Curve = readonly (readonly [t: number, v: number])[];

/** The arc: a discharge a period, `hz` times a second, heard in `band` at sharpness `q`. */
export interface Buzz {
  hz: Curve;
  band: Curve;
  q: number;
  /** Its level; the sound lasts as long as it does. */
  vol: Curve;
  /** How far each period strays from the last in length and in strength, a share. */
  rough: number;
  /** The share of its low, dull body under the arc. */
  body?: number;
}
/** Sparks: `rate` of them a second at random, each in its own place round `band`, the fainter the more numerous. */
export interface Sparks {
  rate: Curve;
  band: Curve;
  q: number;
  vol: Curve;
}
export interface Current {
  buzz?: readonly Buzz[];
  sparks?: readonly Sparks[];
  /** Its air and what rings in it. */
  blow?: Blow;
  /**
   * How hard its loudest runs into the shaper: the grit. 1, next to clean; past 2 it is heard as a loudspeaker torn, and the
   * user turned it down ("very saturated", 2026-12-31).
   */
  drive: number;
  /** How far its quieter parts are brought up to its loudest, 0 to 1: its weight, with no harmonic of its own. */
  glue?: number;
}

/** `c` read as time goes on, along a straight line, or by even steps of pitch (`geo`). */
const reader = (c: Curve, geo = false) => {
  let k = 0;
  return (t: number): number => {
    while (k < c.length - 1 && t >= c[k + 1][0]) {
      k++;
    }
    const [t0, a] = c[k];
    const [t1, b] = c[k + 1] ?? c[k];
    const u = t1 > t0 ? Math.max(0, (t - t0) / (t1 - t0)) : 0;
    return geo ? a * (b / a) ** u : a + (b - a) * u;
  };
};
const samples = (c: Curve) => new Float32Array(Math.ceil(c.at(-1)![0] * RATE) + 1);
/** The loudest the curve `c` asks for: what each part is brought to. */
const most = (c: Curve) => Math.max(...c.map(([, v]) => v));
/** How dull the body is: its one-pole low-pass's share. */
const DULL = 0.06;

const buzzed = ({ hz, band, q, vol, rough, body = 0 }: Buzz, seed: number): Float32Array => {
  const rand = mulberry(seed);
  const out = samples(vol);
  const [pitch, place, loud] = [reader(hz, true), reader(band, true), reader(vol)];
  const pass = bandpass(RATE);
  let [phase, long, strong, low] = [0, 1, 1, 0];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const f = pitch(t);
    phase += (f * long) / RATE;
    let x = 0;
    if (phase >= 1) {
      phase %= 1;
      long = 1 + rough * rand();
      strong = 1 - rough * (1 + rand());
      // As strong at any pitch.
      x = 9 * strong * Math.sqrt(120 / f);
    }
    low += (strong * (1 - 2 * phase) - low) * DULL;
    out[i] = loud(t) * ((1 - body) * pass(x, place(t), q) + body * low);
  }
  return level(out, most(vol));
};

const sparked = ({ rate, band, q, vol }: Sparks, seed: number): Float32Array => {
  const rand = mulberry(seed);
  const out = samples(vol);
  const [often, place, loud] = [reader(rate), reader(band, true), reader(vol)];
  const pass = bandpass(RATE);
  let own = 1;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x = 0;
    if ((rand() + 1) / 2 < often(t) / RATE) {
      x = rand() ** 3;
      own = 2 ** (0.8 * rand());
    }
    out[i] = loud(t) * pass(x, Math.min(16000, place(t) * own), q);
  }
  return level(out, most(vol));
};

/** Seconds the glue takes to come and to go, slower than a period of the lowest body; and the level under which it lifts no more. */
const [COMES, GOES, FLOOR] = [0.012, 0.09, 0.12];
/** `s`, its peaks at 1, its quieter parts brought up by `glue`: the gain rides its envelope, never its wave. */
const glued = (s: Float32Array, glue: number): Float32Array => {
  const e = new Float32Array(s.length);
  const [up, down] = [Math.exp(-1 / (COMES * RATE)), Math.exp(-1 / (GOES * RATE))];
  let k = FLOOR;
  for (let i = 0; i < s.length; i++) {
    e[i] = k = Math.max(FLOOR, Math.abs(s[i]), k * down);
  }
  for (let i = s.length - 1; i >= 0; i--) {
    e[i] = k = Math.max(e[i], k * up);
  }
  return s.map((x, i) => x * e[i] ** -glue);
};

/** Renders `c` as mono samples, its loudest at `peak`; `seed` its noise and its strays. */
export const current = (
  { buzz = [], sparks = [], blow, drive, glue = 0 }: Current,
  seed: number,
  peak: number,
): Float32Array => {
  const parts = [
    ...buzz.map((b, i) => buzzed(b, seed * 17 + i)),
    ...sparks.map((s, i) => sparked(s, seed * 23 + i)),
    ...(blow ? [forge(blow, seed)] : []),
  ];
  const out = new Float32Array(Math.max(...parts.map(p => p.length)));
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) {
      out[i] += p[i];
    }
  }
  // At its peak first: `drive` is then the same grit for one part as for five.
  const whole = level(out, 1);
  return level(
    (glue ? glued(whole, glue) : whole).map(x => Math.tanh(drive * x)),
    peak,
  );
};
