import { describe, expect, it } from 'vitest';
import { MAPS } from '../../../src/shared/maps';
import { ashore, navOf } from '../../../src/shared/nav';
import { floorAt } from '../../../src/shared/physics/collision';
import { build } from '../../../src/shared/world';
import { tacticsOf } from '../buildings/brushes';
import { SQUAD_SIZE } from '../data';
import { pointsOf } from '../points';
import { BONUSES, landingOf } from '../reinforce';
import { clearOf, dropLanding } from './land';

describe('where the dropship sets down and lets its squad out', () => {
  const w = build(tacticsOf(MAPS.highline));
  const pad = pointsOf('highline', w)[BONUSES.indexOf('pad')].at;
  // Every drop point: each side's landing zone, and the pad (C) for whichever side holds it.
  const drops = [0, 1].flatMap(team => [
    { team, spot: landingOf(w, team), name: `zone ${team}` },
    { team, spot: pad, name: `pad ${team}` },
  ]);

  it.each(drops)(
    '$name: the squad stands out of the hull’s footprint, on the roof',
    ({ team, spot }) => {
      const { at, yaw, places } = dropLanding(w, spot, team);
      expect(places).toHaveLength(SQUAD_SIZE);
      // Each his own place, not one heap at the ramp's foot.
      places.forEach((p, k) =>
        places
          .slice(k + 1)
          .forEach(q => expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeGreaterThan(1)),
      );
      for (const p of places) {
        expect(clearOf(at, yaw, p), `${p} under the ship at ${at}`).toBe(true);
        expect(Math.abs(floorAt(w, p[0], p[2], at[1] + 1.5) - at[1])).toBeLessThan(1);
        const on = ashore(navOf(w), w, p);
        expect(
          on && Math.hypot(on[0] - p[0], on[2] - p[2]),
          `${p} off the walkable roof`,
        ).toBeLessThan(0.5);
      }
    },
  );

  it('sets the ship down on its zone’s level, by the spot', () => {
    for (const team of [0, 1]) {
      const spot = landingOf(w, team);
      const { at } = dropLanding(w, spot, team);
      expect(Math.hypot(at[0] - spot[0], at[2] - spot[2])).toBeLessThanOrEqual(10.01);
      expect(at[1]).toBeCloseTo(spot[1]);
    }
  });
});
