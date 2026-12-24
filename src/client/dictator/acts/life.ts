// What keeps the Dictator's acts from moving as one block: his own smooth noise, breath and swaying,
// each a function of the act's seconds, so that every client and every render sees the same.
import { noise } from '../../../shared/maths/noise';
import { back, ease, span } from '../../shape/ease';
import { BROKEN } from './data';

/** The noise's seed: his own (laugh.ts's too). */
const SEED = 1917;
const TAU = 2 * Math.PI;

/** Smooth noise in [-1, 1] of the channel `k` at `t` seconds, about `rate` turns a second. */
export const drift = (t: number, k: number, rate = 1.3): number =>
  2 * noise(t * rate + 40, k * 3.7, SEED) - 1;

/** 0 to 1 and back over [a, b], smooth. */
export const bump = (t: number, a: number, b: number): number =>
  Math.sin(Math.PI * span(t, a, b)) ** 2;

/** A knock at `t0`: at once out to 1, then dying in a few swings over about `over` seconds. */
export const knock = (t: number, t0: number, over = 0.5, hz = 2.6): number => {
  const u = t - t0;
  return u <= 0
    ? 0
    : Math.min(1, u / 0.05) *
        Math.exp((-3.2 * u) / over) *
        Math.cos(TAU * hz * Math.max(0, u - 0.05));
};

/** `t` from `a` to `b`, faster and faster as a fall: 0 to 1. */
export const falling = (t: number, [a, b]: number[], power = 2): number => span(t, a, b) ** power;

/** `t` from `a` to `b` eased, `late` seconds behind; `over` past its end and back. */
export const eased = (t: number, [a, b]: number[], late = 0, over = 0): number =>
  over ? back(span(t - late, a, b), over) : ease(span(t - late, a, b));

/** A panting breath in [-1, 1], in quicker than out, never twice alike: about `rate` a second. */
export const panting = (t: number, rate: number): number => {
  const at = TAU * (rate * t + 0.22 * drift(t, 71, 0.7));
  return (
    (0.86 * Math.sin(at + 0.45 * Math.sin(at)) + 0.14 * drift(t, 72, 3.1)) *
    (0.8 + 0.3 * drift(t, 73, 0.9))
  );
};

/** A strained body's shake in [-1, 1]. */
export const shake = (t: number, k: number): number =>
  0.5 * Math.sin(TAU * (8.7 * t + 0.31 * k)) +
  0.3 * Math.sin(TAU * (12.9 * t + 0.77 * k)) +
  0.4 * drift(t, 60 + k, 11);

/** Where the stunned man sways at `t`: to his left and forward, about -1 to 1 each. */
export const swaying = (t: number): [number, number] => {
  // His nearly going over, then the jerk that catches him: slow out, quick back, past it.
  const [every, far] = BROKEN.lapse;
  let [side, on] = [0, 0];
  const n = Math.floor(t / every);
  for (const i of [n - 1, n]) {
    const at = (i + 0.35 + 0.22 * drift(i * 1.7, 81, 1)) * every;
    const u = t - at;
    if (i >= 0 && u > 0 && u < 2.2) {
      const w =
        u < 0.75 ? ease(u / 0.75) : Math.exp(-3.4 * (u - 0.75)) * Math.cos(TAU * 0.95 * (u - 0.75));
      const way = i * 2.4 + 0.9 + drift(i * 1.3, 82, 1);
      side += (far / BROKEN.trunk) * w * Math.cos(way) * (1 + 0.3 * drift(i, 83, 1));
      on += 0.8 * (far / BROKEN.trunk) * w * Math.sin(way);
    }
  }
  return [
    side +
      0.5 * Math.sin(TAU * 0.29 * t + 0.6) +
      0.22 * Math.sin(TAU * 0.67 * t + 2.1) +
      0.4 * drift(t, 74, 0.8),
    on +
      0.36 * Math.sin(TAU * 0.37 * t + 2.2) +
      0.16 * Math.sin(TAU * 0.83 * t) +
      0.36 * drift(t, 75, 0.9),
  ];
};
