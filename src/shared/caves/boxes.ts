// The boxes left of the caves' rock round its air (layout.ts), each as large as the rock allows, so that they run into
// each other; and the lid nobody goes over.
import { TEX } from '../types';
import type { Brush } from '../world';
import type { Spans } from './layout';
import { CELL, ROCK } from './map.data';

const [X0, Z0] = [ROCK.x[0], ROCK.z[0]];
const [BASE, SKY] = ROCK.y;

/** The rock over a square: what is not air. */
const solid = (air: Spans): [number, number][] => {
  const out: [number, number][] = [];
  let y: number = BASE;
  for (const [lo, hi] of air) {
    if (lo > y) {
      out.push([y, lo]);
    }
    y = hi;
  }
  if (y < SKY) {
    out.push([y, SKY]);
  }
  return out;
};

/**
 * The boxes round `air`, a square of the plan each, NX a row and NZ rows. What stands under the sky on a square that is `shut`
 * is a bound to a body: no way over it, no hold on it (Brush.sheer, slick).
 */
export const boxesOf = (
  air: readonly Spans[],
  NX: number,
  NZ: number,
  shut: (i: number, k: number) => boolean,
): Brush[] => {
  const rock = air.map(solid);
  const full = (i: number, k: number, lo: number, hi: number) =>
    i >= 0 && k >= 0 && i < NX && k < NZ && rock[k * NX + i].some(([a, b]) => a <= lo && b >= hi);
  /** Whether air touches the rock from `lo` to `hi` of a square: over it, under it or beside it, corners too. */
  const seen = (i: number, k: number, lo: number, hi: number) => {
    if (lo > BASE || hi < SKY) {
      return true;
    }
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        if (air[(k + b) * NX + i + a]?.length) {
          return true;
        }
      }
    }
    return false;
  };
  const done = new Set<string>();
  const brushes: Brush[] = [];
  for (let k = 0; k < NZ; k++) {
    for (let i = 0; i < NX; i++) {
      for (const [lo, hi] of rock[k * NX + i]) {
        const id = (a: number, b: number) => `${a},${b},${lo},${hi}`;
        if (done.has(id(i, k)) || !seen(i, k, lo, hi)) {
          continue;
        }
        /** Whether the squares from (a0, b0) to (a1, b1) are all rock there, and one of them new. */
        const row = (a0: number, a1: number, b0: number, b1: number) => {
          let fresh = false;
          for (let b = b0; b <= b1; b++) {
            for (let a = a0; a <= a1; a++) {
              const same = rock[b * NX + a].some(s => s[0] === lo && s[1] === hi);
              if (!full(a, b, lo, hi) || (same && shut(a, b) !== shut(i, k))) {
                return false;
              }
              fresh ||= !done.has(id(a, b)) && same && seen(a, b, lo, hi);
            }
          }
          return fresh;
        };
        /** Grown one way then the other. */
        const grow = (first: 0 | 1): [number, number, number, number] => {
          let [a0, a1, b0, b1] = [i, i, k, k];
          for (const w of first ? [1, 0] : [0, 1]) {
            if (w) {
              while (row(a0, a1, b1 + 1, b1 + 1)) {
                b1++;
              }
              while (row(a0, a1, b0 - 1, b0 - 1)) {
                b0--;
              }
            } else {
              while (row(a1 + 1, a1 + 1, b0, b1)) {
                a1++;
              }
              while (row(a0 - 1, a0 - 1, b0, b1)) {
                a0--;
              }
            }
          }
          return [a0, a1, b0, b1];
        };
        const [p, q] = [grow(0), grow(1)];
        const size = ([a0, a1, b0, b1]: number[]) => (a1 - a0 + 1) * (b1 - b0 + 1);
        const [a0, a1, b0, b1] = size(p) >= size(q) ? p : q;
        for (let b = b0; b <= b1; b++) {
          for (let a = a0; a <= a1; a++) {
            done.add(id(a, b));
          }
        }
        brushes.push({
          min: [X0 + a0 * CELL, lo, Z0 + b0 * CELL],
          max: [X0 + (a1 + 1) * CELL, hi, Z0 + (b1 + 1) * CELL],
          top: TEX.ROCK,
          side: TEX.ROCK,
          ...(hi < SKY && shut(i, k) && { sheer: true, slick: true }),
        });
      }
    }
  }
  // Nobody stands on the rock's top, nor goes over it.
  const lid: Brush[] = [];
  const open = (i: number, k: number) => air[k * NX + i].some(s => s[1] >= SKY);
  for (let k = 0; k < NZ; k++) {
    for (let i = 0; i < NX; i++) {
      let a = i;
      while (a < NX && !open(a, k)) {
        a++;
      }
      if (a === i) {
        continue;
      }
      const [x0, x1] = [X0 + i * CELL, X0 + a * CELL];
      const z = Z0 + k * CELL;
      const above = lid.find(b => b.min[0] === x0 && b.max[0] === x1 && b.max[2] === z);
      if (above) {
        above.max[2] = z + CELL;
      } else {
        lid.push({
          min: [x0, SKY, z],
          max: [x1, SKY + 1, z + CELL],
          top: TEX.ROCK,
          side: TEX.ROCK,
          sheer: true,
        });
      }
      i = a;
    }
  }
  return [...brushes, ...lid];
};
