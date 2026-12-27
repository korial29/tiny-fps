import { clamp } from '../head';
import { SPLIT } from '../lofts';
import type { Skin } from '../lofts';
import type { Slices } from '../../shape/slices';
import type { Shape, Trunk } from './types';

/** Smoothstep of k, clamped to 0..1: the weight of a relaxed vertex. */
export const soft = (k: number) => clamp(k) ** 2 * (3 - 2 * clamp(k));

/** Relaxes the armpits; the neighbours of each vertex, which the channels and the eye's shoulders use too. */
export function* armpits(s: Shape, { hole }: Trunk): Slices<Set<number>[]> {
  const { lod, xeno, v, w, t } = s;
  // The armpits relaxed: each vertex round them drawn toward the mean of its neighbours, the
  // shrinking undone every other pass (Taubin), fading out from the middle of the region. The
  // trunk splits at one height, so the shoulder stood out over the armpit in a step; relaxed, it
  // is a fold (the user, 2026-11-09).
  const near = Array.from({ length: w.length }, () => new Set<number>());
  for (let i = 0; i < t.length; i += 3) {
    for (let e = 0; e < 3; e++) {
      near[t[i + e]].add(t[i + ((e + 1) % 3)]).add(t[i + ((e + 2) % 3)]);
    }
  }
  const pull = Array.from({ length: w.length }, (_, k) => {
    const [ax, y] = [Math.abs(v[k * 6]), v[k * 6 + 1]];
    // The xeno's: a taller region round its narrower shoulders, near too (the user,
    // 2026-11-15: the joint of the shoulder and the arm still odd).
    return xeno
      ? soft((0.11 - Math.abs(y - SPLIT + 0.005)) / 0.05) *
          soft(Math.min(ax - 0.04, 0.245 - ax) / 0.035)
      : soft((0.075 - Math.abs(y - SPLIT + 0.01)) / 0.035) *
          soft(Math.min(ax - 0.05, 0.255 - ax) / 0.03);
  });
  hole.forEach(k => (pull[k] = 0));
  // Close only: farther the step does not show, and the eye's own body never sees its armpits.
  for (let pass = 0; pass < (lod == 3 ? (xeno ? 40 : 24) : xeno && lod == 1 ? 24 : 0); pass++) {
    yield;
    const k0 = pass % 2 ? -0.53 : 0.5;
    const next = v.slice();
    pull.forEach((g, k) => {
      if (g > 0 && near[k].size) {
        // Across and in depth only: each keeps its height, so no row crosses another.
        for (const r of [0, 2]) {
          let m = 0;
          near[k].forEach(n => (m += v[n * 6 + r]));
          next[k * 6 + r] += g * k0 * (m / near[k].size - v[k * 6 + r]);
        }
      }
    });
    next.forEach((c, i) => (v[i] = c));
  }
  return near;
}

/** The vertices the eye's own body relaxes once posed, their neighbours and their triangles; none but at lod 2. */
export const shoulders = (s: Shape, near: Set<number>[]): Skin['r'] => {
  const { lod, v, w, t } = s;
  // The eye's own shoulders bend hard when its arms come up (a katana held before it), on few
  // rows: the vertices round them are relaxed once posed, in skin() (the user, 2026-11-09).
  let r: Skin['r'];
  if (lod == 2) {
    const tris = Array.from({ length: w.length }, () => [] as number[]);
    for (let i = 0; i < t.length; i += 3) {
      for (let e = 0; e < 3; e++) {
        tris[t[i + e]].push(i);
      }
    }
    const ks: number[] = [];
    const gs: number[] = [];
    for (let k = 0; k < w.length; k++) {
      const [ax, y] = [Math.abs(v[k * 6]), v[k * 6 + 1]];
      const g =
        soft(Math.min(ax - 0.07, 0.34 - ax) / 0.04) * soft(Math.min(y - 1.2, 1.6 - y) / 0.06);
      // Not the poles, where many triangles meet: drawn to their ring, they would sink in a dimple.
      if (g > 0 && near[k].size && near[k].size <= 8) {
        ks.push(k);
        gs.push(g);
      }
    }
    const [no, n, to, tt] = [[0], [] as number[], [0], [] as number[]];
    for (const k of ks) {
      n.push(...near[k]);
      no.push(n.length);
      tt.push(...tris[k]);
      to.push(tt.length);
    }
    r = {
      k: new Uint32Array(ks),
      g: new Float32Array(gs),
      no: new Uint32Array(no),
      n: new Uint32Array(n),
      to: new Uint32Array(to),
      t: new Uint32Array(tt),
    };
  }
  return r;
};
