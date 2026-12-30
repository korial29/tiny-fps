// A weapon switched on (SOUND.BOOT) from its numbers (data.ts): its click, then a whine that eases onto
// its note, with a breath of air, and a soft tone once it is ready. render() (../render.ts) calls it.
import { bandpass } from '../bandpass';
import { RATE, mulberry, synth } from '../synth';
import type { Voice } from '../synth';
import { BREATH, LEVEL, NOTE, ORDERS, READY, WHINE, WIDE, YIELDS } from './data';
import type { Env } from './data';

/** The breath's noise. */
const SEED = 350;

/** As synth()'s: a straight attack, a quadratic decay that ends at 0. */
const envelope = ([a, s, d]: Env, t: number) =>
  t < a ? t / a : t < a + s ? 1 : Math.max(0, (a + s + d - t) / d) ** 2;

/** The whine's lowest tone `t` seconds after the press, Hz: most of the way at once, then eased onto its note. */
export const pitchAt = (t: number) =>
  NOTE.from * (NOTE.to / NOTE.from) ** (1 - Math.exp(-t / NOTE.tau));

/** Its samples, summed clean, after its `click` with the noise of `seed`. */
export const powerUp = (click: Voice, seed: number): Float32Array => {
  const [a, s, d] = READY.env;
  const out = new Float32Array(Math.ceil((READY.late + a + s + d) * RATE));
  out.set(synth(click, seed).map(Math.tanh));
  const [band, rand] = [bandpass(RATE), mulberry(SEED)];
  const shut = 1 - Math.exp((-2 * Math.PI * BREATH.top) / RATE);
  let [turns, low, lower] = [0, 0, 0];
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const hz = pitchAt(t);
    turns += hz / RATE;
    const over = (NOTE.from / hz) ** YIELDS;
    let x = 0;
    for (const [order, vol, phase] of ORDERS) {
      const at = 2 * Math.PI * (order * turns + phase);
      x += (order > 1 ? over : 1) * vol * (0.9 * Math.sin(at) + 0.2 * Math.sin(at * (1 + WIDE)));
    }
    x *= envelope(WHINE, t);
    const on = t - READY.late;
    if (on > 0) {
      x += READY.vol * envelope(READY.env, on) * Math.sin(2 * Math.PI * READY.order * NOTE.to * on);
    }
    low += (band(rand(), (BREATH.hz * hz) / NOTE.from, BREATH.q) - low) * shut;
    lower += (low - lower) * shut;
    const swell = envelope(BREATH.env, t) * Math.min(1, t / BREATH.env[0]);
    out[i] += LEVEL * (x + BREATH.vol * swell * lower);
  }
  return out;
};
