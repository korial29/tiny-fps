// The Dictator's lightning (boss/storm.ts): each pattern told in time, no more bolts at once than a
// snapshot carries, half the arena's floor clear at any time, and never the same pattern twice.
import { describe, expect, it } from 'vitest';
import { STRIKES_MAX } from '../protocol/boss';
import { BOLT_R, MID, WARN } from './acts';
import { boltsOf, cast, centreOf, lengthOf, PATTERN, patternOf, spell } from './storm';
import type { Bolt } from './storm';

/** The bolts told and not fallen yet at the tick `t`, those at a red's feet put at the middle. */
const pending = (bolts: readonly Bolt[], t: number) => bolts.filter(b => b.at <= t && t < b.at + WARN);

/** The share of the arena's floor (22 by 22 m, between the aisles) no bolt of `bolts` covers. */
const clear = (bolts: readonly Bolt[]): number => {
  let [free, all] = [0, 0];
  for (let x = -11; x <= 11; x += 0.5) {
    for (let z = -11; z <= 11; z += 0.5) {
      all++;
      free += bolts.every(b => Math.hypot(b.x - x, b.z - z) > BOLT_R) ? 1 : 0;
    }
  }
  return free / all;
};

describe('the storm’s patterns', () => {
  it('keep at least half the floor clear, and the wire’s count, at every tick', () => {
    for (const pattern of Object.values(PATTERN)) {
      for (let seed = 1; seed <= 6; seed++) {
        const bolts = boltsOf(pattern, seed, 0, [0, 0], 2, [3, 4, 5]);
        for (let t = 0; t < lengthOf(bolts); t++) {
          const now = pending(bolts, t);
          expect(now.length).toBeLessThanOrEqual(STRIKES_MAX);
          expect(clear(now), `pattern ${pattern} seed ${seed} tick ${t}`).toBeGreaterThanOrEqual(
            0.5,
          );
        }
      }
    }
  });

  it('never come twice running, and are the same for the same seed', () => {
    const draws = (seed: number) => {
      const s = spell();
      return Array.from({ length: 30 }, () => {
        cast(s, seed, false, [0, 0], 2, []);
        return s.last;
      });
    };
    const a = draws(5);
    expect(draws(5)).toEqual(a);
    expect(new Set(a)).toEqual(new Set(Object.values(PATTERN)));
    a.slice(1).forEach((p, k) => expect(p).not.toBe(a[k]));
    expect(patternOf(1, 0, -1)).toBeGreaterThanOrEqual(0);
  });

  it('chain by two when he is hurt, the second once the first has fallen', () => {
    const [one, two] = [spell(), spell()];
    const first = cast(one, 3, false, [0, 0], 2, [3]);
    const both = cast(two, 3, true, [0, 0], 2, [3]);
    expect(two.casts).toBe(2);
    expect(both).toBeGreaterThan(first);
    expect(two.bolts.slice(one.bolts.length).every(b => b.at >= first)).toBe(true);
  });

  it('give up the hunting bolts with nobody up, and centre near the arena’s middle', () => {
    for (let seed = 0; seed < 12; seed++) {
      const s = spell();
      cast(s, seed, false, [0, 0], -1, []);
      expect(s.last).not.toBe(PATTERN.HUNT);
    }
    expect(centreOf([0, -3], undefined)).toEqual([0, -3]);
    const [x, z] = centreOf([0, -3], [30, -3]);
    expect([x, z]).toEqual([MID, -3]);
  });
});
