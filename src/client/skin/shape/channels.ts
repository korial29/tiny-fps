import { LIMB } from '../../../shared/types';
import { CHANNELS, shift } from '../../face/features';
import { onHead } from '../head';
import type { Skin } from '../lofts';
import type { Slices } from '../../shape/slices';
import type { Shape } from './types';

/** The head's channels (none far, on the eye's own body or on the xeno); `near` from armpits(). */
export function* channels(s: Shape, near: Set<number>[]): Slices<Skin['m']> {
  const { lod, xeno, tier, v, w, t, l, g, uvs } = s;
  // The channels: each field of features.ts on the vertices it moves, and what it does to the
  // normals of those and of their neighbours.
  const m: Skin['m'] = [];
  if (tier > 0 && lod != 2 && !xeno) {
    // The lids' roots are asked for again by every channel that moves a lid.
    const seen = new Map<number, number>();
    const surf = (x: number, y: number) => {
      const key = Math.abs(x) * 1e3 + y;
      const z = seen.get(key) ?? onHead(Math.abs(x), y);
      seen.set(key, z);
      return z;
    };
    // Only the head's vertices and triangles are in it: the channels are baked in a few
    // milliseconds, when a runner first comes close.
    const heads = g.flatMap((k, i) => (k ? [i] : []));
    const tris = l.flatMap((part, i) => (part == LIMB.HEAD ? [i * 3] : []));
    const P = Float32Array.from({ length: w.length * 3 }, (_, i) => v[((i / 3) | 0) * 6 + (i % 3)]);
    const N = new Float32Array(w.length * 3);
    for (let ch = 0; ch < CHANNELS; ch++) {
      yield;
      const moved = new Map<number, number[]>();
      for (const i of heads) {
        const p = v.slice(i * 6, i * 6 + 6);
        const d = shift(ch, p, g[i], uvs[i], p.slice(3), surf);
        if (d && Math.hypot(d[0], d[1], d[2]) > 2e-5) {
          moved.set(i, d);
          for (let r = 0; r < 3; r++) {
            P[i * 3 + r] += d[r];
          }
        }
      }
      // The head's normals with the channel full on, as normals() makes them.
      N.fill(0);
      for (const i of tris) {
        const [a, b, d] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
        const [ux, uy, uz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
        const [wx, wy, wz] = [P[d] - P[a], P[d + 1] - P[a + 1], P[d + 2] - P[a + 2]];
        const f = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
        for (const k of [a, b, d]) {
          N[k] += f[0];
          N[k + 1] += f[1];
          N[k + 2] += f[2];
        }
      }
      const all = new Set<number>();
      moved.forEach((_, i) => {
        all.add(i);
        // Not the neck's row, the trunk's: its normal is the trunk's too.
        near[i].forEach(k => g[k] && all.add(k));
        for (let r = 0; r < 3; r++) {
          P[i * 3 + r] = v[i * 6 + r];
        }
      });
      const idx = [...all].sort((a, b) => a - b);
      const d = new Float32Array(idx.length * 6);
      idx.forEach((i, k) => {
        d.set(moved.get(i) ?? [0, 0, 0], k * 6);
        const n = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
        for (let r = 0; r < 3; r++) {
          d[k * 6 + 3 + r] = N[i * 3 + r] / n - v[i * 6 + 3 + r];
        }
      });
      m.push({ i: new Uint16Array(idx), d });
    }
  }
  return m;
}
