import { BASE, SORI, TIP } from './constants';
import type { Vec3 } from '../mesh';

/** Sum of vectors, each times a number. */
export const sum = (...t: [Vec3, number][]): Vec3 =>
  [0, 1, 2].map(i => t.reduce((s, [v, k]) => s + v[i] * k, 0)) as Vec3;
export const cross = ([a, b, c]: Vec3, [d, e, f]: Vec3): Vec3 => [
  b * f - c * e,
  c * d - a * f,
  a * e - b * d,
];
export const sgn = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
export const rnd = (n: number) => {
  const x = Math.sin(n * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);

/** The y of the blade's middle at `f` ahead of the grip: it bends toward the spine, most at the point, the edge on the outside of the curve. */
export const bend = (f: number) => SORI * ((f - BASE) / (TIP - BASE)) ** 2;
