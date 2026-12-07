import { describe, expect, it } from 'vitest';
import { rest, solve } from '../rig';
import { bent, straightOf } from './bend';
import { firstOf, shapeOf, sweep } from './tail';
import type { Lash } from './tail';
import { stored } from '../render/store';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { DENSE, FRAMES } from './data/bend';
import { BEAD } from './data/back';
import { HOOKED, DOWN } from './data/tail';

type Vec = number[];
const cr = (a: Vec, b: Vec) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const W = 10;

/** The vertex shader's mode 5 (render/shader.ts) for vertex `o` of the store, in JS. */
const pose = (o: number, d: Float32Array, Z: number, n: number, S: number, k: number) => {
  const p = [
    stored[o],
    stored[o + 1] + stored[o + 7] * (k - 1),
    stored[o + 2] + stored[o + 9] * (k - 1),
  ];
  const cx = stored[o + 6];
  let z = cx / Z;
  let i: number;
  let l: number;
  if (z < DENSE) {
    z *= S;
    i = Math.min(Math.max(Math.floor(z), 0), DENSE * S - 1);
    l = z - i;
    i++;
  } else {
    i = Math.min(Math.max(Math.floor(z), DENSE), n - 1);
    l = z - i;
    i += DENSE * S - DENSE + 1;
  }
  if (cx < 0) {
    i = 0;
    l = 0;
  }
  l = Math.min(Math.max(l, 0), 1);
  const A = d.subarray(i * 8, i * 8 + 8);
  const B = d.subarray(i * 8 + 8, i * 8 + 16);
  const sg = A[0] * B[0] + A[1] * B[1] + A[2] * B[2] + A[3] * B[3] < 0 ? -l : l;
  let E = [0, 1, 2, 3].map(j => (1 - l) * A[j] + sg * B[j]);
  let F = [0, 1, 2, 3].map(j => (1 - l) * A[4 + j] + sg * B[4 + j]);
  const L = Math.hypot(...E);
  E = E.map(x => x / L);
  F = F.map(x => x / L);
  const e = E.slice(0, 3);
  const f = F.slice(0, 3);
  const t = cr(e, p);
  const et = cr(e, t);
  const ef = cr(e, f);
  return [0, 1, 2].map(j => p[j] + 2 * (E[3] * t[j] + et[j] + E[3] * f[j] - F[3] * e[j] + ef[j]));
};

const PERMS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

describe('the xenomorph’s tail bent by the shader', () => {
  const s = solve(rest([1, 2, 3], 0.7));
  const hue = [0.9, 0.2, 0.1];

  it('fits its frames in the shader’s array at every level of detail', () => {
    for (const lod of [0, 1, 3]) {
      const { n } = straightOf(lod);
      expect(n - DENSE + DENSE * BEAD[lod].length + 2, `lod ${lod}`).toBeLessThanOrEqual(FRAMES);
    }
  });

  it('draws the tail with its frames and the stinger as another piece', () => {
    for (const lod of [0, 1, 3]) {
      const list: Pieces = [];
      bent(list, s, 1.3, 0.4, HOOKED, hue, lod);
      expect(list.length, `lod ${lod}`).toBe(2);
      expect(list[0].b?.d.length).toBeGreaterThan(0);
      expect(list[1].b).toBeUndefined();
    }
  });

  it('puts every triangle within 1.5 cm of where tail() sweeps it', () => {
    for (const lod of [1, 3]) {
      for (const [name, lash] of [
        ['HOOKED', HOOKED],
        ['DOWN', DOWN],
      ] as [string, Lash][]) {
        const list: Pieces = [];
        bent(list, s, 1.3, 0.4, lash, hue, lod);
        const { m, b } = list[0];
        const v = new Verts();
        sweep(v, shapeOf(s, 1.3, 0.4, lash, 0).curve, firstOf(s, lod), lod);
        let worst = 0;
        for (let k = 0; k < m.count; k += 3) {
          const G = [0, 1, 2].map(i => pose((m.first + k + i) * W, b!.d, b!.z, b!.n, b!.s, b!.k));
          const C = [0, 1, 2].map(i => [
            v.a[(k + i) * W],
            v.a[(k + i) * W + 1],
            v.a[(k + i) * W + 2],
          ]);
          const best = Math.min(
            ...PERMS.map(pp =>
              Math.max(...[0, 1, 2].map(i => Math.hypot(...G[i].map((x, j) => x - C[pp[i]][j])))),
            ),
          );
          worst = Math.max(worst, best);
        }
        expect(worst, `${name} lod ${lod}`).toBeLessThan(0.015);
      }
    }
  });
});
