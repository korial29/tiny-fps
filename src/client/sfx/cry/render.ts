// The crawler's leap cry rendered into samples (data.ts): no DOM, no Web Audio, as synth.ts.
import { lcgSigned } from '../../../shared/maths/rng';
import { bandpass } from '../bandpass';
import { RATE } from '../synth';
import { CRAWLER_CRY } from './data';
import type { Curve, LeapCry, Part } from './data';

const SEED = 131;

/** The value of `c` at the share `u` of its part. */
const along = (c: Curve, u: number): number => {
  let k = 0;
  while (k + 1 < c.length && c[k + 1][0] <= u) {
    k++;
  }
  const [a, b] = [c[k], c[k + 1]];
  return b ? a[1] * (b[1] / a[1]) ** Math.max(0, (u - a[0]) / (b[0] - a[0])) : a[1];
};

/** What rounds a saw's jump at phase `p`, `dt` a sample (polyBLEP): at 3 kHz a bare one aliases. */
const blep = (p: number, dt: number): number => {
  if (p < dt) {
    const x = p / dt;
    return 2 * x - x * x - 1;
  }
  if (p > 1 - dt) {
    const x = (p - 1) / dt;
    return x * x + 2 * x + 1;
  }
  return 0;
};

/** Adds the part `p` to `out`, its noise from `rand`. */
const lay = (out: Float32Array, p: Part, rand: () => number): void => {
  const n = Math.round(p.len * RATE);
  const from = Math.round(p.at * RATE);
  const torn = p.torn ?? 0;
  let [phase, stroke, bend, loud] = [0, 0, 1, 1];
  const band = bandpass(RATE);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const u = t / p.len;
    let x = rand();
    if (p.hz && p.wave !== 'noise') {
      const dt = (along(p.hz, u) * bend) / RATE;
      phase += dt;
      if (phase >= 1) {
        phase -= 1;
        bend = 1 + rand() * torn;
        loud = 1 + rand() * torn * 3;
      }
      x =
        (p.wave === 'sine' ? Math.sin(2 * Math.PI * phase) : 1 - 2 * phase + blep(phase, dt)) *
        loud;
    }
    if (p.band) {
      x = band(x, along(p.band.hz, u), p.band.q);
    }
    if (p.teeth) {
      stroke = (stroke + along(p.teeth.hz, u) / RATE) % 1;
      x *= p.teeth.floor + (1 - p.teeth.floor) * Math.exp(-p.teeth.dry * stroke);
    }
    const env = Math.min(1, t / p.up) * Math.min(1, ((p.len - t) / p.off) ** 2);
    out[from + i] += x * env * p.vol;
  }
};

/** Renders a leap cry as mono samples at RATE, peaking at its `vol`, the same each time. */
export const leapCry = (c: LeapCry = CRAWLER_CRY): Float32Array => {
  const out = new Float32Array(
    Math.max(...c.parts.map(p => Math.round(p.at * RATE) + Math.round(p.len * RATE))),
  );
  const rand = lcgSigned(SEED);
  for (const p of c.parts) {
    lay(out, p, rand);
  }
  const top = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const full = Math.tanh(c.drive);
  return out.map(x => (Math.tanh((c.drive * x) / top) / full) * c.vol);
};
