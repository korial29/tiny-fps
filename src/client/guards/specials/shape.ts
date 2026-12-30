// The meshes of the special attacks, made once: grids the shaders bend into the ring, the crescent and the whirl's rim (glsl.ts), and what flies.
import { hash } from '../../../shared/maths/hash';
import { SPECIALS as S } from './data';

/** A grid of `n` by the rows `v`: two triangles a cell, each vertex (u, v), u from 0 to 1. */
const grid = (o: number[], n: number, v: readonly number[]): void => {
  for (let j = 1; j < v.length; j++) {
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [i / n, (i + 1) / n, v[j - 1], v[j]];
      o.push(a, c, b, c, b, d, a, c, b, d, a, d);
    }
  }
};
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** The ring (v under 0 and over 1: its light on the ground behind and ahead), then the crescent; how many vertices each has. */
export const grids = (): { v: number[]; ring: number; blade: number } => {
  const v: number[] = [];
  const { sides, rows } = S.ring;
  grid(v, sides, [-1, ...steps(rows), 2]);
  const ring = v.length / 2;
  grid(v, S.blade.n, steps(S.blade.rows));
  return { v, ring, blade: v.length / 2 - ring };
};

/** Floats a vertex of what flies: its place on the piece, the piece's four numbers of chance. */
export const FLOATS = 7;
const chance = (i: number, s: number) => [0, 1, 2, 3].map(k => hash(i, k, s));
const QUAD = [
  [0, -1],
  [1, -1],
  [1, 1],
  [0, -1],
  [1, 1],
  [0, 1],
];

/** The sparks, a quad each, then the stones, eight faces each, uneven; how many vertices of each. */
export const bits = (): { v: number[]; sparks: number; stones: number } => {
  const v: number[] = [];
  for (let i = 0; i < S.bits.sparks; i++) {
    const c = chance(i, 5);
    QUAD.forEach(([x, y]) => v.push(x, y, 0, ...c));
  }
  for (let i = 0; i < S.bits.stones; i++) {
    const c = chance(i, 6);
    const far = (k: number) => 0.6 + 0.7 * hash(i, k, 7);
    for (let f = 0; f < 8; f++) {
      const [x, y, z] = [f & 1 ? 1 : -1, f & 2 ? 1 : -1, f & 4 ? 1 : -1];
      v.push(x * far(+(x > 0)), 0, 0, ...c);
      v.push(0, y * far(2 + +(y > 0)), 0, ...c);
      v.push(0, 0, z * far(4 + +(z > 0)), ...c);
    }
  }
  const sparks = 6 * S.bits.sparks;
  return { v, sparks, stones: v.length / FLOATS - sparks };
};
