import { describe, expect, it } from 'vitest';
import { CUTS } from '../../shared/constants/blade';
import { CUT } from '../../shared/types';
import { createFlow } from './flow';
import type { Flow } from './flow';
import { GUARD } from './poses';
import { bent, flowing, poised, stroking } from './progress';
import { block } from './stop';

const apart = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
/** The hands and the blade tick by tick of `cuts`, the first blocked before its tick `at` is drawn. */
const played = (cuts: number[], at?: number, late = false) => {
  const f: Flow = createFlow(1);
  return cuts.flatMap((cut, n) =>
    Array.from({ length: CUTS[cut].ticks }, (_, k) => {
      if (!n && k === at) {
        block(f, late);
      }
      const p = { cut, chain: n < cuts.length - 1 && k > 5, heavy: false, charge: 0 };
      flowing(f, p, k / CUTS[cut].ticks);
      return { k: [...poised(p, f.prog, 0, f)], b: [...bent(p, f.prog, f)], f: { ...f } };
    }),
  );
};
const PLAIN = [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH];

describe('a blocked cut', () => {
  it('stops where the blades meet, springs back and is in the guard at the end of its swing', () => {
    for (const cut of PLAIN) {
      const { strike } = CUTS[cut];
      const [free, stopped] = [played([cut]), played([cut], strike)];
      expect(stopped.slice(0, strike).map(v => v.k)).toEqual(free.slice(0, strike).map(v => v.k));
      const met = free[strike - 1].k;
      // Past the meeting it goes on through the foe by no more than a tick or two's way.
      const deepest = Math.max(...free.map(v => apart(v.k, met)));
      const after = Math.max(...stopped.slice(strike, strike + 7).map(v => apart(v.k, met)));
      expect(after).toBeLessThan(0.8 * deepest);
      expect(apart(stopped.at(-1)!.k, GUARD)).toBeLessThan(0.15);
    }
  });

  it('is the same told of before it is drawn, and waits for the blades to meet', () => {
    const { strike } = CUTS[CUT.LEFT];
    const [early, free] = [played([CUT.LEFT], 4, true), played([CUT.LEFT])];
    expect(early.slice(0, strike - 1).map(v => v.k)).toEqual(
      free.slice(0, strike - 1).map(v => v.k),
    );
    expect(apart(early[strike + 4].k, free[strike + 4].k)).toBeGreaterThan(0.2);
  });

  it('goes into the chained cut without a jump, which then strikes as ever', () => {
    for (const [a, b] of [
      [CUT.LEFT, CUT.RIGHT],
      [CUT.RIGHT, CUT.SLASH],
      [CUT.SLASH, CUT.LEFT],
    ]) {
      const n = CUTS[a].ticks;
      const [free, stopped] = [played([a, b]), played([a, b], CUTS[a].strike)];
      const step = (v: typeof free, i: number) => apart(v[i].k, v[i - 1].k);
      // No quicker than the cut itself is.
      const most = Math.max(...free.slice(1, n).map((_, i) => step(free, i + 1)));
      for (let i = CUTS[a].strike + 1; i < n + 6; i++) {
        expect(step(stopped, i)).toBeLessThan(most);
      }
      expect(step(stopped, n)).toBeLessThan(step(free, n) + 0.05);
      expect(stopped[n].f.stop).toBeUndefined();
      const s = n + CUTS[b].strike;
      expect(apart(stopped[s].k, free[s].k)).toBeLessThan(1e-6);
      expect(apart(stopped[s].b, free[s].b)).toBeLessThan(1e-6);
    }
  });

  it('leaves no ribbon past the stop, and no stop out of a cut', () => {
    const v = played([CUT.LEFT], CUTS[CUT.LEFT].strike)[CUTS[CUT.LEFT].strike + 1];
    expect(stroking(CUT.LEFT, v.f.prog, Infinity, v.f)).toHaveLength(1);
    const f = createFlow(1);
    block(f);
    expect(f.stop).toBeUndefined();
  });
});
