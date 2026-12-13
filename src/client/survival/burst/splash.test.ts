import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../../shared/map';
import { build } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { GLOB_LIFE, MARK_LIFE, PIECE_LIFE, SPREAD } from './data';
import { createSplashes } from './splash';

const world = build(HIGHLINE);
const eye: Vec3 = [0, 2, 5];

/** A burst `h` metres over a roof after the steps `steps`: what it draws, and the lowest and widest of it. */
const after = (h: number, steps: number[]) => {
  const s = createSplashes();
  const [x, y, z] = world.def.teams[0].spawns[0];
  s.burst([x, y + h, z], world);
  steps.forEach(dt => s.update(dt));
  const [solids, ichor]: number[][] = [[], []];
  s.solids(solids);
  s.ichor(ichor, eye);
  const all = [...solids, ...ichor];
  const ys = all.filter((_, i) => i % STRIDE === 1).map(v => v - y);
  const wide = ichor.filter((_, i) => i % STRIDE === 0).map(v => Math.abs(v - x));
  return { solids, ichor, low: Math.min(...ys), wide: Math.max(...wide), all };
};

describe('a crawler’s burst', () => {
  it('spreads about a metre over SPREAD, falls, leaves its mark a while, then nothing', () => {
    const [start, spread] = [after(0.25, [0.01]), after(0.25, [SPREAD])];
    expect(spread.wide).toBeGreaterThan(2 * start.wide);
    expect(spread.wide).toBeGreaterThan(0.5);
    // Nothing sinks under the floor but a shard's own half thickness.
    for (const t of [0.1, SPREAD, 0.4, 0.8, PIECE_LIFE - 0.1]) {
      expect(after(0.25, [t]).low).toBeGreaterThan(-0.2);
    }
    const mark = after(0.25, [PIECE_LIFE + 0.1]);
    expect(mark.solids).toHaveLength(0);
    expect(mark.ichor.length).toBeGreaterThan(0);
    expect(after(0.25, [MARK_LIFE + GLOB_LIFE]).all).toHaveLength(0);
  });

  it('is the same at any frame rate', () => {
    const [a, b] = [after(1.8, [0.3]), after(1.8, Array(30).fill(0.01))];
    expect(b.all).toHaveLength(a.all.length);
    expect(Math.max(...a.all.map((v, i) => Math.abs(v - b.all[i])))).toBeLessThan(1e-6);
  });
});
