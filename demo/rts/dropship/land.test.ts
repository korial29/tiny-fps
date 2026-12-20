import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../src/shared/maps';
import { build } from '../../../src/shared/world';
import { tacticsOf } from '../buildings/brushes';
import { landingOf } from '../reinforce';
import { shipLanding } from './land';

describe('where the dropship sets down', () => {
  const w = build(tacticsOf(MAPS.highline));

  it('finds level roof by each side’s landing zone, 10 m off, on the zone’s own level', () => {
    for (const team of [0, 1]) {
      const spot = landingOf(w, team);
      const { at } = shipLanding(w, spot, team);
      expect(Math.hypot(at[0] - spot[0], at[2] - spot[2])).toBeCloseTo(10);
      expect(at[1]).toBeCloseTo(spot[1]);
    }
  });
});
