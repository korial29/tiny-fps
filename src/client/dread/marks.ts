// What is painted on the Dreadnought's plates: hazard stripes, the Terran star.
import { ROLE } from '../../shared/kit';
import { relief } from '../emblem/relief';
import { along } from '../shape/vec';
import { cross, dot, sub, unit } from '../mesh';
import { vertex } from '../shape/emit';
import type { Lay, Outline } from './forge';
import { decal } from './forge';
import { BLACK, PALE, YELLOW } from './data/paint';
import { metal } from './paint';
import type { State } from './paint';

/** The part of the convex outline `q` with its u over (`way` 1) or under (-1) `x`. */
const cutAt = (q: Outline, x: number, way: number): Outline =>
  q.flatMap((a, i) => {
    const b = q[(i + 1) % q.length];
    const [da, db] = [(a[0] - x) * way, (b[0] - x) * way];
    const t = da / (da - db);
    return [
      ...(da >= 0 ? [a] : []),
      ...(da * db < 0 ? [[x, a[1] + (b[1] - a[1]) * t] as const] : []),
    ];
  });

/** Slanted yellow and black stripes over `w` by `h` metres round the middle of `lay`, `h0` off it, `n` of each. */
export const hazard = (
  out: number[],
  lay: Lay,
  w: number,
  h: number,
  n: number,
  h0: number,
  s: State,
) => {
  const step = w / (2 * n);
  const slant = Math.min(h, step * 2);
  for (let i = -Math.ceil(slant / step); i < 2 * n; i++) {
    const x = -w / 2 + i * step;
    const q = cutAt(
      cutAt(
        [
          [x, -h / 2],
          [x + step, -h / 2],
          [x + step + slant, h / 2],
          [x + slant, h / 2],
        ],
        -w / 2,
        1,
      ),
      w / 2,
      -1,
    );
    if (q.length > 2) {
      decal(out, lay, [q], h0, metal(i & 1 ? BLACK : YELLOW, s));
    }
  }
};

/** Pale bars side by side, `w` by `h` metres each, in short lengths that follow a bent plate. */
export const bars = (
  out: number[],
  lay: Lay,
  n: number,
  w: number,
  h: number,
  h0: number,
  s: State,
) => {
  const cuts = 4;
  const polys = Array.from({ length: n * cuts }, (_, i) => {
    const x = (Math.floor(i / cuts) - (n - 1) / 2) * w * 1.9;
    const [lo, hi] = [i % cuts, (i % cuts) + 1].map(k => k / cuts - 0.5);
    const [a, z] = [x + lo * h * 0.2, x + hi * h * 0.2];
    return [
      [a - w / 2, lo * h],
      [a + w / 2, lo * h],
      [z + w / 2, hi * h],
      [z - w / 2, hi * h],
    ] as const;
  });
  decal(out, lay, polys, h0 + 0.008, metal(PALE, s));
};

/** The Terran star, `r` metres from its middle to its rim, raised off the plate; five plain points far off. */
export const star = (out: number[], lay: Lay, r: number, h0: number, s: State) => {
  if (!s.q) {
    const at = (turn: number, k: number) =>
      [r * k * Math.sin((turn * Math.PI) / 5), r * k * Math.cos((turn * Math.PI) / 5)] as const;
    const kites = [0, 2, 4, 6, 8].map(
      i => [[0, 0], at(i - 1, 0.42), at(i, 1), at(i + 1, 0.42)] as const,
    );
    decal(out, lay, kites, h0 + 0.01, metal(PALE, s));
    return;
  }
  for (const { at, rgb, side } of relief(ROLE.MARINE)) {
    if (side) {
      continue;
    }
    const p = at.map(([x, y, z]) => lay(x * r, y * r, h0 + Math.max(0, z) * r * 0.35));
    const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
    const [x, y] = [at[0][0] * r, at[0][1] * r];
    const away = dot(n, sub(lay(x, y, h0 + 0.1), lay(x, y, h0))) < 0;
    const face = away ? along([0, 0, 0], n, -1) : n;
    const q = away ? [...p].reverse() : p;
    for (let k = 1; k < q.length - 1; k++) {
      for (const c of [q[0], q[k], q[k + 1]]) {
        vertex(out, c, face, rgb, -1);
      }
    }
  }
};
