import { afterEach, describe, expect, it } from 'vitest';
import { ALOFT } from '../../shared/caves/data';
import { CEILING } from '../../shared/constants/health';
import { MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { setDive } from '../xeno/hang/dive';
import { UP } from './cast/host';
import { createGrit } from './grit';

const DT = 1 / 60;
const EYE: Vec3 = [0, 1.7, 0];
const HUNG = {
  ...UP,
  ...{ id: 5, yaw: 0.4, x: 3, y: 4.2, z: -2, mode: MODE.CLING, wall: SIDE.CEILING },
} as PlayerState;

/** The heights and the vertices of a frame's grit. */
const frame = (g: ReturnType<typeof createGrit>) => {
  const v: number[] = [];
  g.draw({ v, eye: EYE, dt: DT, others: [{ ...HUNG, id: 4 }, HUNG] });
  return { n: v.length / 10, ys: v.filter((_, i) => i % 10 === 1), v };
};
/** Its warning, tick by tick. */
const warns = (g: ReturnType<typeof createGrit>) =>
  Array.from({ length: ALOFT.WARN }, (_, i) => {
    setDive(HUNG.id, ALOFT.WARN - i);
    return frame(g);
  });

afterEach(() => setDive(-1, 0));

describe('the grit under one about to drop', () => {
  it('is nothing while none warns', () => {
    const g = createGrit();
    expect([frame(g).n, g.count]).toEqual([0, 0]);
  });

  it('comes at the first tick of the warning, from the rock over it, and falls', () => {
    const g = createGrit();
    const all = warns(g);
    expect(all[0].n).toBeGreaterThan(0);
    expect(Math.max(...all[0].ys)).toBeLessThan(HUNG.y + CEILING.H + 0.2);
    const low = all.map(f => Math.min(...f.ys));
    expect(low.at(-1)).toBeLessThan(low[0] - 1);
    expect(all.every(f => f.n > 0 && f.v.every(Number.isFinite))).toBe(true);
    expect(Math.max(...all.map(f => f.n))).toBeLessThan(3500);
  });

  it('is all gone soon after it has dropped', () => {
    const g = createGrit();
    warns(g);
    setDive(-1, 0);
    let last = g.count;
    for (let i = 0; i < 100; i++) {
      frame(g);
      expect(g.count).toBeLessThanOrEqual(last);
      last = g.count;
    }
    expect(last).toBe(0);
  });

  it('falls the same each time', () => {
    expect(warns(createGrit()).at(-1)!.v).toEqual(warns(createGrit()).at(-1)!.v);
  });
});
