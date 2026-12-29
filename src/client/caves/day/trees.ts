// The clearing's trees and bushes: leaves painted lit, seen from both sides, as the ferns are (plants.ts); no light
// of the frame is worked out on them.
import { hash } from '../../../shared/caves/layout';
import { palm } from '../../jungle/models';
import type { Vec3 } from '../../mesh';
import { STRIDE, sub, unit } from '../../mesh';
import { across, add, times, turned } from '../dress/shapes';
import type { Ring } from '../dress/shapes';
import { noise3 } from '../skin';
import { BARK, CROWNS, FOREST, MOSSY, PALMS, SUNWARD } from './glade.data';

const sun = unit(SUNWARD);
/** How lit a leaf that faces `n` is, by the sun and the sky over it. */
const lit = (n: Vec3) =>
  0.6 + 0.2 * n[1] + 0.72 * Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]);
/** Its normal is the sky's, as a fern's (painted()). */
const vert = (out: number[], p: Vec3, [r, g, b]: Vec3) => out.push(...p, 0, 1, 0, r, g, -2, b);

/** What `make` adds, given the sky's normal: the sun's glint is worked out on this layer too, and made some leaves white. */
export const painted = (out: number[], make: () => void) => {
  const from = out.length;
  make();
  for (let i = from; i < out.length; i += STRIDE) {
    [out[i + 3], out[i + 4], out[i + 5]] = [0, 1, 0];
  }
};

/** Wood along `rings`, its bark in ridges, painted lit: the sky's side light, dark under `mid` less `r` (`mid`: by the place, where it leans), as green as `moss` on top. */
export const log = (
  out: number[],
  rings: readonly Ring[],
  mid: number | ((p: Vec3) => number),
  r: number,
  sides: number,
  seed: number,
  moss = 0,
) =>
  painted(out, () =>
    turned(
      out,
      rings,
      sides,
      (_, round, p) => {
        const k = Math.round(round * sides) % sides;
        const ridge = 0.72 + 0.5 * hash(k, seed, 74) + 0.25 * noise3(...p, 0.7, 75);
        const up = Math.max(-1, Math.min(1, (p[1] - (typeof mid === 'number' ? mid : mid(p))) / r));
        // Moss on what is on top of it, in patches.
        const green = moss * Math.max(0, Math.min(1, 1.6 * up + 1.8 * noise3(...p, 1.1, 76)));
        const [a, b, c] = BARK.map((v, i) => v + (MOSSY[i] - v) * green);
        return [a, b, -2, c].map((v, i) => (i === 2 ? v : v * ridge * (0.72 + 0.42 * up))) as [
          number,
          number,
          number,
          number,
        ];
      },
      { rough: 0.13, seed: 1 + seed },
    ),
  );

/** A clump of leaves round `at`, `r` wide: a dark heart nothing is seen through, big leaves on it. */
export const clump = (out: number[], at: Vec3, r: number, hue: Vec3, seed: number, leaves = 64) => {
  const rnd = (k: number) => hash(seed, k, 71);
  const dark = times(hue, 0.42);
  const flat = 0.78;
  // A bush is seen from beside it: its heart well under its leaves.
  const heart = r < 1 ? 0.78 : 1;
  painted(out, () =>
    turned(
      out,
      [-0.8, -0.35, 0.2, 0.6, 0.86].map((y, i) => [
        add(at, [0, 1, 0], y * r * flat * heart),
        r * heart * [0.35, 0.74, 0.8, 0.56, 0][i],
      ]),
      7,
      t => [dark[0] * (0.6 + 0.8 * t), dark[1] * (0.6 + 0.8 * t), -2, dark[2]],
      { rough: 0.16, seed: rnd(0) * 6 },
    ),
  );
  for (let i = 0; i < leaves; i++) {
    // Even over the ball, its underside left bare.
    const y = 1 - (1.62 * (i + 0.5)) / leaves;
    const e = 2.39996 * i + 0.6 * rnd(i + 10);
    const w = Math.sqrt(1 - y * y);
    const n: Vec3 = [w * Math.cos(e), y, w * Math.sin(e)];
    const k = r * (0.84 + 0.24 * rnd(i + 100));
    const foot = add(at, [n[0] * k, n[1] * k * flat, n[2] * k]);
    const [a, b] = across(n);
    const turn = 6.28 * rnd(i + 200);
    // The fewer the larger.
    const len =
      (0.3 + 0.22 * rnd(i + 300)) *
      Math.min(1.5, 0.2 + 0.6 * r) *
      Math.min(1.4, Math.sqrt(64 / leaves));
    const along = unit(
      add(add(times(a, Math.cos(turn)), b, Math.sin(turn)), add(n, [0, -0.5, 0]), 0.55),
    );
    const side = times(unit(add(times(b, Math.cos(turn)), a, -Math.sin(turn))), 0.42 * len);
    const c = times(hue, lit(n) * (0.75 + 0.5 * rnd(i + 400)));
    const q: Vec3[] = [
      add(foot, side),
      add(foot, side, -1),
      add(foot, along, 1.5 * len),
      add(foot, along, -0.6 * len),
    ];
    for (const j of [0, 1, 2, 0, 2, 1, 0, 1, 3, 0, 3, 1]) {
      vert(out, q[j], j === 2 ? times(c, 1.18) : c);
    }
  }
};

/** A broad tree standing on `p`, `h` high, its crown `r` wide, of clumps of so many `leaves`. */
export const tree = (out: number[], p: Vec3, h: number, r: number, seed: number, leaves = 64) => {
  const rnd = (k: number) => hash(seed, k, 72);
  const hue = CROWNS[Math.floor(rnd(1) * CROWNS.length)];
  const lean: Vec3 = [0.9 * (rnd(2) - 0.5), 0, 0.9 * (rnd(3) - 0.5)];
  const at = (t: number): Vec3 => add(add(p, [0, 1, 0], t * h * 0.82), lean, t * t * 1.6);
  const trunk = [0, 0.3, 0.7, 1].map((t): Ring => [at(t), 0.05 * h * (1.15 - 0.75 * t)]);
  log(out, trunk, p[1] - 0.2 * h, h, 7, seed);
  const n = 5 + Math.floor(2 * rnd(5));
  for (let i = 0; i < n; i++) {
    const e = 6.28 * ((i + 0.6 * rnd(20 + i)) / (n - 1));
    const d = i ? r * (0.62 + 0.25 * rnd(30 + i)) : 0;
    const y = i ? -0.32 * r + 0.55 * r * rnd(40 + i) : 0.3 * r;
    const c = add(at(1), [d * Math.cos(e), y, d * Math.sin(e)]);
    clump(out, c, r * (i ? 0.52 + 0.16 * rnd(50 + i) : 0.68), hue, seed * 13 + i, leaves);
  }
};

/** The jungle's own palm (jungle/models.ts) on `p`, leaning the way `to`, its colours lit here. */
export const leaning = (out: number[], p: Vec3, to: Vec3, seed: number) => {
  const v: number[] = [];
  const l = PALMS.lean * (0.6 + 0.8 * hash(seed, 1, 73));
  palm(v, ...p, PALMS.r, seed, 1, to[0] * l, to[2] * l, 1, 0.62 + 0.2 * hash(seed, 2, 73));
  for (let i = 0; i < v.length; i += STRIDE) {
    const k = 0.95 * lit([v[i + 3], v[i + 4], v[i + 5]]);
    [v[i + 3], v[i + 4], v[i + 5]] = [0, 1, 0];
    v[i + 6] *= k;
    v[i + 7] *= k;
    v[i + 8] = -2;
    v[i + 9] *= k;
  }
  // Its fronds from under too: the caves draw one side of a face.
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const q = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + (k + 1) * STRIDE));
    for (const k of [0, 1, 2, 0, 2, 1]) {
      for (const f of q[k]) {
        out.push(f);
      }
    }
  }
};

/** The forest behind (glade.data.ts FOREST): crowns by its lumps, lighter on them than between. */
export const forest = (put: (p: Vec3) => number[]) => {
  const { at, r, y, lump, cols, rows } = FOREST;
  const point = (i: number, j: number): Vec3 => {
    const e = (6.2832 * (i % cols)) / cols;
    const t = j / (rows - 1);
    const p: Vec3 = [
      at[0] + Math.cos(e) * r[0],
      y[0] + (y[1] - y[0]) * Math.sin(1.5708 * t),
      at[1] + Math.sin(e) * r[1],
    ];
    const n = noise3(...p, 4.2, 81) + 0.5 * noise3(...p, 1.9, 82);
    const back = 9 * t * t - 1.6 * n;
    return [p[0] + Math.cos(e) * back, p[1] + lump * n * t, p[2] + Math.sin(e) * back];
  };
  for (let i = 0; i < cols; i++) {
    const a = point(i, 0);
    const out = put(a);
    for (let j = 0; j + 1 < rows; j++) {
      const q = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)];
      const [u, v] = [sub(q[2], q[0]), sub(q[3], q[1])];
      const n = unit([
        v[1] * u[2] - v[2] * u[1],
        v[2] * u[0] - v[0] * u[2],
        v[0] * u[1] - v[1] * u[0],
      ]);
      const inward = n[0] * (at[0] - a[0]) + n[2] * (at[1] - a[2]) < 0 ? -1 : 1;
      const face = times(n, inward);
      const c = q.map(p => {
        const k = 0.62 + 0.5 * noise3(...p, 1.9, 82) + 0.1 * noise3(...p, 0.9, 83);
        const hue = noise3(...p, 7, 84) > 0.1 ? CROWNS[0] : CROWNS[1];
        return times(hue, Math.max(0.35, k) * lit(face));
      });
      for (const k of inward > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
        vert(out, q[k], c[k]);
      }
    }
  }
};
