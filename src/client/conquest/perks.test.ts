import { describe, expect, it } from 'vitest';
import { PERKS } from '../../shared/perks/data';
import { ROLE } from '../../shared/kit';
import { REGIONS, TERRITORIES } from './data';
import { perksOf } from './perks';
import { begin } from './state';

describe('region bonuses', () => {
  it('has one bonus a region, by its key, in ring order', () => {
    expect([...PERKS]).toEqual([...REGIONS]);
  });

  it('gives the home region at the start, and loses it with one of its territories', () => {
    const c = begin(ROLE.MARINE, 3, 1);
    expect(perksOf(c)).toEqual(['highline']);
    c.owners['gutter-mile'] = ROLE.NINJA;
    expect(perksOf(c)).toEqual([]);
  });

  it('gives each region held whole, and none held in part', () => {
    const c = begin(ROLE.NINJA, 3, 1);
    for (const t of TERRITORIES) {
      c.owners[t.id] = t.region == 'highline' ? ROLE.HUNTER : ROLE.NINJA;
    }
    c.owners['bell-ruins'] = ROLE.HUNTER;
    expect(perksOf(c)).toEqual(['landfall', 'tranquility']);
  });
});
