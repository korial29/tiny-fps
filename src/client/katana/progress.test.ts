import { describe, expect, it } from 'vitest';
import { swingOf } from '../../shared/blade';
import { CUTS, HEAVY } from '../../shared/constants/blade';
import { CUT } from '../../shared/types';
import { AMPLE, AMPLE_TRUNK, bent, bentOwn, poised, progress, stroking } from './progress';
import { DEFLECT, GUARD, PARRY_IN, PARRY_OUT, deflect, parrying } from './poses';
import { strikeOf } from './testing';

describe('progress', () => {
  const p = (swing: number, cut: number = CUT.LEFT) => ({ swing, cut });

  it('is -1 when it is not cutting, 0 at the start and counts the ticks', () => {
    expect(progress(-1, p(0), 0.016)).toBe(-1);
    expect(progress(0.5, {}, 0.016)).toBe(-1);
    const t = CUTS[CUT.LEFT].ticks;
    expect(progress(-1, p(t), 0.016)).toBe(0);
    expect(progress(-1, p(t / 2), 0.016)).toBe(0.5);
  });

  it('runs on with the time between the ticks, never behind the count nor more than two ticks ahead of it', () => {
    const t = CUTS[CUT.LEFT].ticks;
    let was = progress(-1, p(t - 5), 0);
    for (let i = 0; i < 20; i++) {
      was = progress(was, p(t - 5), 1 / 240);
      const at = 5 / t;
      expect(was).toBeGreaterThanOrEqual(at - 1e-9);
      expect(was).toBeLessThanOrEqual(at + 2 / t + 1e-9);
    }
    // A slow frame still stops at two ticks.
    expect(progress(was, p(t - 5), 1)).toBeCloseTo(5 / t + 2 / t);
    // Never past the end.
    expect(progress(0.99, p(1), 1)).toBe(1);
    // Behind the count: it catches up at once.
    expect(progress(0.1, p(t - 15), 0.001)).toBeCloseTo(15 / t, 2);
  });

  it('starts again at once with a new swing', () => {
    const t = CUTS[CUT.SLASH].ticks;
    expect(progress(0.95, p(t, CUT.SLASH), 0.016)).toBeLessThan(2 / t + 1e-9);
  });

  it('draws the trail only through the cut, not the wind-up nor the recovery', () => {
    expect(stroking(0, -1, Infinity)[1]).toBeUndefined();
    for (let c = 0; c < CUTS.length; c++) {
      const [at, span] = stroking(c, strikeOf(c), Infinity);
      expect(at).toBe(strikeOf(c));
      expect(span![0]).toBeLessThan(at);
      expect(span![1]).toBeGreaterThan(at);
      // Never the wind-up's turn, nor the blade once it has stopped.
      expect(span![0]).toBeGreaterThan(at - 0.11);
      expect(span![1]).toBeLessThan(at + 0.14);
    }
    // The parry's own sweep, whatever the cut.
    expect(stroking(0, 0.3, PARRY_IN)).toEqual([PARRY_IN, [0, 2 * PARRY_IN]]);
  });

  it('turns the trunk to the right less in his own eyes, as much to the left', () => {
    const least = (f: typeof bent) =>
      Math.min(...Array.from({ length: 60 }, (_, i) => f({ cut: CUT.RIGHT }, i / 60)[0]));
    expect(least(bent)).toBeLessThan(-0.4);
    expect(least(bentOwn)).toBeGreaterThan(-0.15);
    expect(bentOwn({ cut: CUT.LEFT }, 0.2)).toEqual(bent({ cut: CUT.LEFT }, 0.2));
  });
});

describe('the charged cut, as drawn', () => {
  const { ticks, hold } = CUTS[CUT.LEFT];

  it('waits at the top of the wind-up while it charges, and runs on slower from there when let go', () => {
    const top = { cut: CUT.LEFT, swing: ticks - hold, charge: 20 };
    // However long the frames, it stays at the top.
    expect(progress(hold / ticks, top, 0.5)).toBeCloseTo(hold / ticks, 9);
    // Let go: the heavy release starts at the top and ends at the end of the cut, HEAVY times as slow.
    const h = swingOf({ cut: CUT.LEFT, heavy: true }).ticks;
    const at = (n: number) => progress(-1, { cut: CUT.LEFT, swing: n, heavy: true }, 0);
    expect(at(h)).toBeCloseTo(hold / ticks, 9);
    expect(at(1)).toBeLessThan(1);
    expect(at(1)).toBeGreaterThan(0.95);
    // A frame of one tick moves it on by a HEAVY-th of a plain tick.
    const one = progress(at(h), { cut: CUT.LEFT, swing: h - 1, heavy: true }, 1 / 60) - at(h);
    expect(one).toBeCloseTo(1 / ticks / HEAVY, 2);
  });

  it('swings the hands AMPLE times as far from the guard across and up on a heavy release, and the trunk AMPLE_TRUNK times', () => {
    // Past the strike, where the release is all its width.
    const p = 0.45;
    const plain = poised({ cut: CUT.LEFT }, p, 0).slice();
    const heavy = poised({ cut: CUT.LEFT, heavy: true }, p, 0).slice();
    for (let j = 0; j < 2; j++) {
      expect(heavy[j] - GUARD[j]).toBeCloseTo((plain[j] - GUARD[j]) * AMPLE, 9);
    }
    expect(heavy.slice(2)).toEqual(plain.slice(2));
    const [t0, t1] = [bent({ cut: CUT.LEFT }, p), bent({ cut: CUT.LEFT, heavy: true }, p)];
    t1.forEach((v, i) => expect(v).toBeCloseTo(t0[i] * AMPLE_TRUNK, 9));
    // Charging at the top, the hands tremble with the clock, a few millimetres.
    const top = hold / ticks;
    const [a, b] = [0.1, 0.13].map(t => poised({ cut: CUT.LEFT, charge: 10 }, top, t).slice(0, 2));
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.0005);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThan(0.012);
  });
});

describe('the parry', () => {
  it('snaps to DEFLECT at PARRY_IN and eases back to the hold by PARRY_OUT', () => {
    expect([-1, 0, PARRY_OUT, Infinity].map(parrying)).toEqual([0, 0, 0, 0]);
    expect(parrying(PARRY_IN)).toBe(1);
    expect(parrying(PARRY_IN / 2)).toBeCloseTo(0.5, 5);
    expect(parrying((PARRY_IN + PARRY_OUT) / 2)).toBeCloseTo(0.5, 5);
  });

  it('moves a hold toward DEFLECT, the blade a unit all the way', () => {
    for (const e of [0, 0.3, 0.7, 1]) {
      const k = deflect(GUARD, e);
      expect(Math.hypot(k[3], k[4], k[5])).toBeCloseTo(1, 6);
    }
    const n = Math.hypot(...DEFLECT.slice(3));
    expect(deflect(GUARD, 1)).toEqual(DEFLECT.map((v, i) => (i < 3 ? v : v / n)));
    expect(deflect(GUARD, 0).slice(0, 3)).toEqual(GUARD.slice(0, 3));
  });
});
