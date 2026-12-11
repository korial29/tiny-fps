import { expect, it } from 'vitest';
import { armor } from './wear';
import { GLOSS, STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';

/** The plate's front drawn at rest: at (x, y), its depth (-z) and unit normal. */
export const front = (build: number, lod: number, bare = false, ninja = false) => {
  const out: number[] = [];
  const s = body(lod, build);
  skin(
    out,
    s,
    solve(rest([0, 0, 0], 0, build)),
    palette([0.9, 0.2, 0.1], undefined, undefined, true),
  );
  const n = out.length;
  armor(out, 0, s, true, undefined, ninja);
  const v = bare ? out.slice(0, n) : out.slice(n);
  return (x: number, y: number) => {
    let best: number[] | undefined;
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      if (!bare && v[i + 8] != GLOSS) {
        continue;
      }
      const [a, b, c] = [i, i + STRIDE, i + 2 * STRIDE];
      const d = (v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (v[b + 1] - v[a + 1]);
      if (Math.abs(d) < 1e-12) {
        continue;
      }
      const u = ((x - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (y - v[a + 1])) / d;
      const w = ((v[b] - v[a]) * (y - v[a + 1]) - (x - v[a]) * (v[b + 1] - v[a + 1])) / d;
      if (u < 0 || w < 0 || u + w > 1) {
        continue;
      }
      const q = (j: number) => v[a + j] + u * (v[b + j] - v[a + j]) + w * (v[c + j] - v[a + j]);
      if (q(5) < -0.3 && (!best || -q(2) > best[0])) {
        const l = Math.hypot(q(3), q(4), q(5));
        best = [-q(2), q(3) / l, q(4) / l, q(5) / l];
      }
    }
    return best!;
  };
};

it("is smooth and even on the man: the light on its left mirrors the right's, close or near", () => {
  for (const lod of [1, 3]) {
    const at = front(0, lod);
    for (let y = 1.24; y < 1.39; y += 0.01) {
      for (let x = 0.005; x < 0.09; x += 0.01) {
        const [p, q] = [at(x, y), at(-x, y)];
        // The skin's own facets are not mirrored: the plate followed them.
        expect(Math.abs(p[0] - q[0])).toBeLessThan(0.0025);
        expect(p[1] * -q[1] + p[2] * q[2] + p[3] * q[3]).toBeGreaterThan(
          Math.cos((4 * Math.PI) / 180),
        );
      }
    }
  }
});

/** The furthest point out of the plate `at` over a breast on the side `k`: [x, y, how far out]. */
export const peak = (at: (x: number, y: number) => number[], k = 1) => {
  let best = [0, 0, 0];
  for (let x = 0.04; x < 0.13; x += 0.005) {
    for (let y = 1.3; y < 1.4; y += 0.005) {
      const d = at(k * x, y)?.[0] ?? 0;
      best = d > best[2] ? [x, y, d] : best;
    }
  }
  return best;
};
/** How far out the plate is at eight points `q` from (x, y), all round it; nothing where its side faces away or it is cut. */
export const ring = (at: (x: number, y: number) => number[], [x, y]: number[], q: number) =>
  [0, 1, 2, 3, 4, 5, 6, 7]
    .map(i => at(x + q * Math.cos((i * Math.PI) / 4), y + q * Math.sin((i * Math.PI) / 4))?.[0])
    .filter(d => d !== undefined);
