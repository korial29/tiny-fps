import { describe, expect, it } from 'vitest';
import { KIND } from '../../../shared/survival/crawler/data';
import { printsFeet, setKin } from './kin';

// The user, 2026-12-12: crawlers leave no footprints (render/fill.ts feeds the soil only the feet
// that print).
describe('the soil under the crawlers', () => {
  it('takes the footprints of men, xenomorphs and zombies, none of a crawler', () => {
    setKin([
      { id: 1, name: 'a', team: 0, color: '#fff' },
      { id: 4, name: 'Xeno', team: 1, color: '#f00', kind: KIND.CRAWLER },
      { id: 5, name: 'Zombie', team: 1, color: '#f00', kind: KIND.ZOMBIE, of: 1 },
    ]);
    expect([1, 3, 4, 5].map(printsFeet)).toEqual([true, true, false, true]);
    setKin([]);
  });
});
