// What grows where the daylight reaches: ferns, tufts of grass, creepers.
import type { Vec3 } from '../../mesh';
import { sub } from '../../mesh';
import { across, add, rocky, times, turned } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { LEAF } from './data';

/** A leaf's triangle, seen from both sides, lit through: its own colour, worked out here from the rock's light. */
const leaf = (out: number[], q: readonly [Vec3, Vec3, Vec3], [r, g, b]: Vec3) => {
  for (const i of [0, 1, 2, 0, 2, 1]) {
    out.push(...q[i], 0, 1, 0, r, g, -2, b);
  }
};

/** A leaf's green at `s`, `k` times as light; `k` goes from about 0.7 to 1.4, from the old leaves to the young. */
const paint = (s: Spot, k: number): Vec3 =>
  times([LEAF[0] * k, LEAF[1], LEAF[2]], k * (s.l / 1.5) ** 1.5);

/** A fern `r` wide: fronds out of one foot, arched, their leaflets shorter to the tip. */
export const fern = (s: Spot, r: number) => {
  const n = 6 + Math.floor(s.r(1) * 4);
  for (let i = 0; i < n; i++) {
    const e = (6.28 * i) / n + 0.7 * s.r(10 + i);
    const len = r * (0.7 + 0.5 * s.r(20 + i));
    const [dx, dz] = [Math.cos(e), Math.sin(e)];
    const w = paint(s, 0.75 + 0.6 * s.r(30 + i));
    const at = (t: number): Vec3 => [
      s.p[0] + dx * len * t,
      s.p[1] + len * (1.15 * t - 0.95 * t * t),
      s.p[2] + dz * len * t,
    ];
    const N = 11;
    for (let k = 0; k < N; k++) {
      const [t, u] = [(k + 0.4) / N, (k + 1.25) / N];
      const [p, q] = [at(t), at(Math.min(1, u))];
      const wide = len * 0.27 * Math.sin(Math.PI * Math.min(1, 0.18 + 0.82 * t)) + 0.01;
      for (const side of [1, -1]) {
        const out: Vec3 = [-dz * side * wide, -0.25 * wide, dx * side * wide];
        leaf(s.out, [p, q, add(add(p, sub(q, p), 1.7), out)], w);
      }
    }
  }
};

/** A tuft of grass, `h` high. */
export const tuft = (s: Spot, h: number) => {
  for (let i = 0; i < 14; i++) {
    const e = 6.28 * s.r(1 + i);
    const d: Vec3 = [Math.cos(e), 0, Math.sin(e)];
    const foot = add(s.p, d, 0.22 * s.r(11 + i));
    const top = add(add(foot, d, h * 0.5 * s.r(51 + i)), [0, 1, 0], h * (0.6 + 0.5 * s.r(31 + i)));
    const side: Vec3 = [-d[2] * 0.011, 0, d[0] * 0.011];
    leaf(s.out, [add(foot, side), add(foot, side, -1), top], paint(s, 0.8 + 0.7 * s.r(71 + i)));
  }
};

/** A creeper hung from `s`, `len` long, its leaves in pairs down it; it swings a little out from the rock (`s.n`). */
export const creeper = (s: Spot, len: number) => {
  const N = Math.max(3, Math.ceil(len / 0.55));
  const [a] = across(s.n);
  const at = (t: number): Vec3 =>
    add(
      add([s.p[0], s.p[1] - t * len, s.p[2]], s.n, 0.05 + 0.12 * Math.sin(3 * t + 6 * s.r(1))),
      a,
      0.22 * Math.sin(4.2 * t + 6 * s.r(2)) * t,
    );
  const rings = Array.from(
    { length: N + 1 },
    (_, i) => [at(i / N), 0.022 * (1.1 - i / N)] as const,
  );
  turned(s.big, rings, 3, rocky(s.slot('root'), s.l));
  for (let k = 0; k < len / 0.17; k++) {
    const p = at(Math.min(1, (k * 0.17) / len));
    const e = 6.28 * s.r(100 + k);
    const l = 0.1 + 0.11 * s.r(300 + k);
    const d: Vec3 = [Math.cos(e) * l, -0.75 * l, Math.sin(e) * l];
    const o: Vec3 = [-Math.sin(e) * l * 0.45, 0.1 * l, Math.cos(e) * l * 0.45];
    leaf(s.big, [p, add(add(p, d, 0.6), o), add(p, d)], paint(s, 0.7 + 0.7 * s.r(500 + k)));
  }
};

/** A thick root down a wall from `s`, `len` long, forked once. */
export const taproot = (s: Spot, len: number) => {
  const [a] = across(s.n);
  for (const fork of [0, 1]) {
    const rings = Array.from({ length: 7 }, (_, i) => {
      const t = i / 6;
      const off = (fork ? 0.55 * Math.max(0, t - 0.3) : 0) + 0.2 * Math.sin(t * 6 + 6 * s.r(3));
      const p: Vec3 = [s.p[0], s.p[1] + 0.2 - t * len * (fork ? 0.8 : 1), s.p[2]];
      return [add(add(p, a, off), s.n, 0.03), 0.075 * (1.15 - t) * (fork ? 0.7 : 1)] as const;
    });
    turned(s.big, rings, 5, rocky(s.slot('root'), s.l), { rough: 0.12, seed: s.r(4) });
  }
};
