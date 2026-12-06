import { describe, expect, it } from 'vitest';
import { GLOSS, STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { palette } from '../skin/head';
import { SPLIT } from '../skin/lofts';
import { body, skin } from '../skin/pose';
import { inSplit, onSplit } from './seam';
import { armor } from './wear';

const corner = (y: number, w: number[]) => [0, y, -0.1, ...w, 0, 0, -1, 0];

describe('the trunk split under the ninja plate', () => {
  it('tells the strip and the edges along the split', () => {
    const strip = [corner(SPLIT, [1, 0, 0]), corner(SPLIT, [0, 1, 0]), corner(SPLIT, [0, 0, 1])];
    const under = [corner(SPLIT, [1, 0, 0]), corner(SPLIT, [0, 1, 0]), corner(1.37, [0, 0, 1])];
    expect(inSplit(strip)).toBe(true);
    expect(inSplit(under)).toBe(false);
    expect(onSplit(under, corner(SPLIT, [0.3, 0.7, 0]), corner(SPLIT, [0.8, 0.2, 0]))).toBe(true);
    expect(onSplit(under, corner(SPLIT, [0.3, 0.7, 0]), corner(1.39, [0.3, 0.2, 0.5]))).toBe(false);
    expect(onSplit(strip, strip[0], strip[1])).toBe(false);
  });

  // The user, 2026-12-06: a crack across his breastplate under the shoulder pad. The plates cut
  // over and under the split met in T-junctions, up to 2 mm apart. Hers stops under the split, its
  // top edge an outline.
  it('leaves no open edge across his breastplate at the split', () => {
    const b = 0;
    const out: number[] = [];
    const s = body(3, b);
    skin(
      out,
      s,
      solve(rest([0, 0, 0], 0, b)),
      palette([0.9, 0.2, 0.1], undefined, undefined, true),
    );
    const from = out.length;
    armor(out, 0, s, true, undefined, true);
    const key = (i: number) => [0, 1, 2].map(j => Math.round(out[i + j] * 2e4)).join(',');
    const edges = new Map<string, number[][]>();
    for (let i = from; i < out.length; i += 3 * STRIDE) {
      if (out[i + 8] != GLOSS) {
        continue;
      }
      for (let j = 0; j < 3; j++) {
        const [p, q] = [i + j * STRIDE, i + ((j + 1) % 3) * STRIDE];
        const e = [key(p), key(q)].sort().join('|');
        edges.set(e, [
          ...(edges.get(e) ?? []),
          [out[p], out[p + 1], out[p + 2], out[q], out[q + 1]],
        ]);
      }
    }
    const open = [...edges.values()].filter(
      es =>
        es.length == 1 &&
        [es[0].slice(0, 2), es[0].slice(3, 5)].every(
          ([x, y]) => Math.abs(y - SPLIT) < 0.01 && Math.abs(x) > 0.02 && Math.abs(x) < 0.14,
        ) &&
        es[0][2] < 0,
    );
    expect(open).toEqual([]);
  });
});
