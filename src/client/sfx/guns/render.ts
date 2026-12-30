// The marine's guns rendered into samples from their recipes (data/): blast waves, filtered white
// noise, struck metal, their echoes, all through one soft saturation. No DOM, no Web Audio.
import { RATE, mulberry } from '../synth';
import { filter } from './filter';
import type { Noise, Recipe, Struck } from './types';

/** Samples between two moves of a filter. */
const STEP = 16;
/** Time constants after which a layer is over, under -78 dB. */
const OVER = 9;
/** How often a rub catches, times a second. */
const CATCHES = 260;
/** Under this nothing is felt, and it only eats the headroom, Hz. */
const FLOOR = 38;
/** Seconds the end is faded over. */
const FADE = 0.04;
/** How far a variant strays from its recipe, as a share: pitches, lengths, volumes; and moments, in seconds. */
const STRAY = { hz: 0.025, tau: 0.1, vol: 0.12, late: 0.0015 };

/** What brings white noise through a filter back to the strength it had: `vol` is then a layer's own level, however narrow it is. */
const makeup = (hz: number, keep: Noise['keep'], q: number) =>
  keep === 'high'
    ? 1
    : Math.sqrt(Math.max(1, RATE / 2 / (hz * (keep === 'low' ? 1.2 : Math.PI / 2 / q))));

type Off = (share: number) => number;

const air = (out: Float64Array, n: Noise, rand: () => number, off: Off) => {
  const { hz, keep = 'band', q = 0.7, rise = 0, hold = 0, grit = 0, sparks = 0 } = n;
  const [from, to] = typeof hz === 'number' ? [hz, hz] : hz;
  const [pitch, tau, vol] = [1 + off(STRAY.hz), n.tau * (1 + off(STRAY.tau)), 1 + off(STRAY.vol)];
  const start = Math.round((n.late ?? 0) * RATE);
  const length = Math.min(out.length - start, Math.ceil((rise + hold + OVER * tau) * RATE));
  const f = filter(RATE);
  f.tune(from * pitch, q);
  let back = makeup(from, keep, q);
  const pass = f[keep];
  // A spark is as strong as the even noise it stands for.
  const [odds, spark] = [sparks / RATE, sparks ? Math.sqrt(RATE / sparks) : 0];
  const every = Math.round(RATE / CATCHES);
  let [rub, wanted] = [1, 1];
  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const dying = t - rise - hold;
    if (from !== to && i % STEP === 0) {
      const at = to + (from - to) * Math.exp(-t / (rise + hold + tau));
      f.tune(pitch * at, q);
      back = makeup(at, keep, q);
    }
    if (grit && i % every === 0) {
      wanted = 1 - grit * Math.abs(rand());
    }
    rub += (wanted - rub) * 0.06;
    let x = rand();
    if (sparks) {
      x = Math.abs(x) < odds ? spark * rand() : 0;
    }
    const env = t < rise ? (t / rise) ** 2 : dying > 0 ? Math.exp(-dying / tau) : 1;
    out[start + i] += n.vol * vol * env * rub * back * pass(x);
  }
};

const strike = (out: Float64Array, s: Struck, rand: () => number, off: Off) => {
  const start = Math.round((s.late ? s.late + off(STRAY.late) : 0) * RATE);
  const hard = s.vol * (1 + off(STRAY.vol));
  for (const [hz, tau0, vol] of s.modes) {
    const tau = tau0 * (1 + off(STRAY.tau));
    const length = Math.min(out.length - start, Math.ceil(OVER * tau * RATE));
    // A damped sine by its recurrence: two products a sample.
    const w = (2 * Math.PI * hz * (1 + off(STRAY.hz))) / RATE;
    const r = Math.exp(-1 / (tau * RATE));
    const [a, b] = [2 * r * Math.cos(w), -r * r];
    // Each mode at its own moment of its swing, as where it is struck decides.
    const phase = Math.PI * rand();
    let y1 = Math.sin(phase - w) / r;
    let y2 = Math.sin(phase - 2 * w) / (r * r);
    for (let i = 0; i < length; i++) {
      const y = a * y1 + b * y2;
      y2 = y1;
      y1 = y;
      // 0.2 ms to its top: struck, with no click of its own.
      out[start + i] += hard * vol * y * Math.min(1, i / 9);
    }
  }
};

/** Renders `r` as mono samples in [-1, 1] at RATE. `seed`: its noise, and what its variant strays by. */
export const renderGun = (r: Recipe, seed: number): Float32Array => {
  const rand = mulberry(seed);
  const strays = mulberry(seed * 7919 + 1);
  const off: Off = share => share * strays();
  const n = Math.ceil(r.secs * RATE);
  const dry = new Float64Array(n);
  for (const [late, len0, vol0] of r.blasts ?? []) {
    const [len, vol] = [len0 * (1 + off(STRAY.tau)), vol0 * (1 + off(STRAY.vol))];
    const start = Math.round(late * RATE);
    for (let i = 0; i < 12 * len * RATE && start + i < n; i++) {
      const u = i / (len * RATE);
      dry[start + i] += vol * (1 - u) * Math.exp(-u);
    }
  }
  r.noise?.forEach(x => air(dry, x, rand, off));
  r.struck?.forEach(x => strike(dry, x, rand, off));
  const wet = Float64Array.from(dry);
  for (const [late, vol, hz] of r.echoes ?? []) {
    const start = Math.round(late * (1 + off(STRAY.tau)) * RATE);
    const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE);
    let low = 0;
    for (let i = start; i < n; i++) {
      low += (dry[i - start] - low) * k;
      wet[i] += vol * low;
    }
  }
  const out = new Float32Array(n);
  const [k, fade] = [1 - Math.exp((-2 * Math.PI * FLOOR) / RATE), FADE * RATE];
  let deep = 0;
  for (let i = 0; i < n; i++) {
    deep += (wet[i] - deep) * k;
    const end = Math.min(1, (n - 1 - i) / fade);
    out[i] = r.vol * Math.tanh(r.drive * (wet[i] - deep)) * end * end;
  }
  return out;
};

/** How many takes of a shot there are: the caller never plays the same twice in a row. */
export const TAKES = 4;
/** The takes of the shot `r`, the noise of each its own. */
export const takes = (r: Recipe, seed: number): Float32Array[] =>
  Array.from({ length: TAKES }, (_, i) => renderGun(r, seed + 101 * i));
