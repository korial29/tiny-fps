// The soft sprites' store: the living puffs of each kind, in the order they were born. No DOM, no GL.
import type { Vec3 } from '../mesh';
import { GLOWS, KIND, MOST, PUFF } from './constants';

export interface Puffs {
  /** A puff of `kind` born at the time `born`, `thick` its opacity (0 to 1). */
  add(
    kind: number,
    p: Vec3,
    born: number,
    v: Vec3,
    life: number,
    from: number,
    to: number,
    thick: number,
    seed: number,
  ): void;
  /** Drops those whose life is over at the time `t`. */
  prune(t: number): void;
  /** How many live, and all of them into `out`: the smoke, then the fire over it. */
  size(): number;
  write(out: Float32Array): number;
  /** A glow drawn this frame alone: from `p` along `d` (metres long), `wide` its half width. */
  glow(p: Vec3, d: Vec3, wide: number, k: number): void;
  /** Forgets the last frame's glows. */
  dim(): void;
}

export const createPuffs = (): Puffs => {
  const pools = [...MOST, GLOWS].map(n => ({ a: new Float32Array(n * PUFF), n: 0, most: n }));
  const push = (kind: number): [Float32Array, number] => {
    const s = pools[Math.max(kind, 0)];
    if (s.n == s.most) {
      // Full: the oldest eighth goes at once, so that a full store does not move itself at each puff.
      const gone = s.most >> 3;
      s.a.copyWithin(0, gone * PUFF, s.n * PUFF);
      s.n -= gone;
    }
    return [s.a, s.n++ * PUFF];
  };
  const add: Puffs['add'] = (kind, p, born, v, life, from, to, thick, seed) => {
    const [a, o] = push(kind);
    a[o] = p[0];
    a[o + 1] = p[1];
    a[o + 2] = p[2];
    a[o + 3] = born;
    a[o + 4] = v[0];
    a[o + 5] = v[1];
    a[o + 6] = v[2];
    a[o + 7] = life;
    a[o + 8] = from;
    a[o + 9] = to;
    a[o + 10] = kind + Math.min(thick, 0.99);
    a[o + 11] = seed;
  };
  return {
    add,
    prune(t) {
      for (const kind of [KIND.SMOKE, KIND.FIRE]) {
        const s = pools[kind];
        let w = 0;
        for (let o = 0; o < s.n * PUFF; o += PUFF) {
          if (s.a[o + 3] + s.a[o + 7] > t) {
            if (w < o) {
              s.a.copyWithin(w, o, o + PUFF);
            }
            w += PUFF;
          }
        }
        s.n = w / PUFF;
      }
    },
    size: () => pools.reduce((n, s) => n + s.n, 0),
    write(out) {
      let at = 0;
      for (const s of pools) {
        out.set(s.a.subarray(0, s.n * PUFF), at);
        at += s.n * PUFF;
      }
      return at / PUFF;
    },
    glow: (p, d, wide, k) => add(KIND.GLOW, p, 0, d, 1, wide, wide, k, 0),
    dim: () => {
      pools[KIND.GLOW].n = 0;
    },
  };
};
