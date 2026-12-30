import { describe, expect, it } from 'vitest';
import { KIND } from '../../../shared/survival/crawler/data';
import { isChief, isGuard } from '../../guards/state';
import { castKin, printsFeet, setKin } from './kin';

// The user, 2026-12-12: crawlers leave no footprints (render/fill.ts feeds the soil only the feet
// that print).
describe('the soil under the crawlers', () => {
  it('takes the footprints of men, xenos and zombies, none of a crawler', () => {
    setKin([
      { id: 1, name: 'a', team: 0, color: '#fff' },
      { id: 4, name: 'Xeno', team: 1, color: '#f00', kind: KIND.CRAWLER },
      { id: 5, name: 'Zombie', team: 1, color: '#f00', kind: KIND.ZOMBIE, of: 1 },
    ]);
    expect([1, 3, 4, 5].map(printsFeet)).toEqual([true, true, false, true]);
    setKin([]);
  });
});

// The user, 2026-12-30: the guards' chief is the boss to beat last, and the same man all along.
describe("the guards' chief", () => {
  const guard = (id: number, chief?: true) =>
    ({ id, name: 'Guard', team: 1, color: '#888', kind: KIND.GUARD, chief }) as const;

  it('wears his outfit by the roster alone, beside the one of a scene, and gives it up with it', () => {
    setKin([guard(4), guard(5, true)]);
    castKin([{ id: -91, kind: KIND.GUARD, chief: true }]);
    expect([4, 5, -91].map(isGuard)).toEqual([true, true, true]);
    expect([4, 5, -91].map(isChief)).toEqual([false, true, true]);
    // His men change round him: he is told again with each roster.
    setKin([guard(5, true), guard(7)]);
    expect([5, 7].map(isChief)).toEqual([true, false]);
    castKin([]);
    setKin([guard(5)]);
    expect([5, -91].map(isChief)).toEqual([false, false]);
    setKin([]);
  });
});
