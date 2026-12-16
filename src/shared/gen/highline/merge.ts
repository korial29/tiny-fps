// The buildings of a generated Highline half merged (plan.ts): two rows of a column into a long
// block over their gap, two columns of a row into a wide one over their street, or a long block
// with an arm across the street, an L of two touching roofs at one height. No DOM, no Node API.
import type { Draw } from '../random';
import { MERGE_DH, MERGES } from './data';
import type { Rect } from './types';

/** A building of the grid: its column, its row from the plaza, its footprint and its roof. */
export interface Cell {
  col: number;
  row: number;
  q: Rect;
  h: number;
}

/**
 * The grid's buildings (by column, then row; none where one is left out) once merged: each merge
 * takes buildings never merged before, within MERGE_DH of each other.
 */
export const merge = (d: Draw, grid: (Cell | undefined)[][]): Cell[] => {
  const taken = new Set<Cell>();
  const out: Cell[] = [];
  const at = (c: number, r: number) => {
    const g = grid[c]?.[r];
    return g && !taken.has(g) ? g : undefined;
  };
  const near = (a: Cell, b: Cell) => Math.abs(a.h - b.h) <= MERGE_DH;
  const cells = grid.flat().filter(c => !!c);
  // A long block: the row's building and the next one out, at the outer one's height (the way to the tower).
  const long = (a: Cell): Cell | undefined => {
    const b = at(a.col, a.row + 1);
    return b && near(a, b) ? { ...a, q: [a.q[0], a.q[1], a.q[2], b.q[3]], h: b.h } : undefined;
  };
  for (let k = d.int(MERGES); k > 0; k--) {
    const kind = d.pick(['long', 'wide', 'ell'] as const);
    const free = cells.filter(c => !taken.has(c));
    if (kind === 'wide') {
      const pairs = free
        .map(a => [a, at(a.col + 1, a.row)] as const)
        .filter((p): p is readonly [Cell, Cell] => !!p[1] && near(p[0], p[1]));
      if (!pairs.length) {
        continue;
      }
      const [a, b] = d.pick(pairs);
      taken.add(a).add(b);
      out.push({ ...a, q: [a.q[0], a.q[1], b.q[2], a.q[3]], h: d.pick([a.h, b.h]) });
      continue;
    }
    const longs = free.filter(a => long(a));
    if (!longs.length) {
      continue;
    }
    const a = d.pick(longs);
    const l = long(a)!;
    const arms =
      kind === 'ell'
        ? [-1, 1]
            .flatMap(s => [a.row, a.row + 1].map(r => [s, at(a.col + s, r)] as const))
            .filter((p): p is readonly [number, Cell] => !!p[1] && near(l, p[1]))
        : [];
    if (kind === 'ell' && !arms.length) {
      continue;
    }
    taken.add(a).add(at(a.col, a.row + 1)!);
    out.push(l);
    if (arms.length) {
      // The arm reaches across the street to the long block's side: its roof joins it.
      const [s, b] = d.pick(arms);
      taken.add(b);
      out.push({
        ...b,
        q: s > 0 ? [l.q[2], b.q[1], b.q[2], b.q[3]] : [b.q[0], b.q[1], l.q[0], b.q[3]],
        h: l.h,
      });
    }
  }
  return [...cells.filter(c => !taken.has(c)), ...out];
};
