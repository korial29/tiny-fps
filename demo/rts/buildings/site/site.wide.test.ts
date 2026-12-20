import { describe, expect, it } from 'vitest';
import { mapOf } from '../../../../src/shared/maps';
import { siteIn, tacticsFor } from './brushes';

/**
 * Seeds beyond site.test.ts's: search.ts finds no room on 2 of seeds 13 to 40 (26 and 29,
 * 2026-12-20: no fair pair or no line spot), which play the bare points between the bases.
 */
const WIDER = Array.from({ length: 28 }, (_, k) => k + 13);

describe('the buildings on more generated Highlines', () => {
  it('find room on all but two, the others playing the bare points', () => {
    const missed = WIDER.filter(s => {
      const plain = mapOf('highline', 'ctf', s);
      const def = tacticsFor('highline', plain);
      if (!siteIn(def)) {
        expect(def).toBe(plain);
        return true;
      }
      return false;
    });
    expect(missed.length).toBeLessThanOrEqual(2);
  });
});
