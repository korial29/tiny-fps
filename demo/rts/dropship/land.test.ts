import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../../src/shared/maps';
import { ashore, navOf } from '../../../src/shared/nav';
import { floorAt } from '../../../src/shared/physics/collision';
import { build } from '../../../src/shared/world';
import { tacticsOf } from '../buildings/brushes';
import { tacticsFor } from '../buildings/site/brushes';
import { MAX_SIZE } from '../data';
import { DRY_BY } from './data';
import { pointsOf } from '../points';
import { BONUSES, landingOf } from '../reinforce';
import { openAt } from '../zone';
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
      expect(places).toHaveLength(MAX_SIZE);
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

describe('where the dropship sets down on Tranquility (lot 4, 2026-12-20)', () => {
  const worlds = [
    ['hand-made', tacticsFor('tranquility', MAPS.tranquility)],
    ['seed 1', tacticsFor('tranquility', mapOf('tranquility', 'ctf', 1))],
    ['seed 3', tacticsFor('tranquility', mapOf('tranquility', 'ctf', 3))],
  ] as const;
  const drops = worlds.flatMap(([name, def]) => {
    const w = build(def);
    const pad = pointsOf('tranquility', w)[BONUSES.indexOf('pad')].at;
    return [0, 1].flatMap(team => [
      { w, team, spot: landingOf(w, team), name: `${name} zone ${team}` },
      { w, team, spot: pad, name: `${name} pad ${team}` },
    ]);
  });

  it.each(drops)(
    '$name: under open sky, the squad out of the hull’s footprint on walkable floor',
    ({ w, team, spot }) => {
      const { at, yaw, places } = dropLanding(w, spot, team);
      expect(Math.hypot(at[0] - spot[0], at[2] - spot[2])).toBeLessThanOrEqual(21.01);
      expect(openAt(w, at[0], at[1], at[2], 3)).toBe(true);
      expect(places).toHaveLength(MAX_SIZE);
      for (const p of places) {
        expect(clearOf(at, yaw, p), `${p} under the ship at ${at}`).toBe(true);
        expect(Math.abs(floorAt(w, p[0], p[2], at[1] + 1.5) - at[1])).toBeLessThan(1);
        const on = ashore(navOf(w), w, p);
        expect(on && Math.hypot(on[0] - p[0], on[2] - p[2]), `${p} off the floor`).toBeLessThan(
          0.5,
        );
      }
    },
  );
});

describe('where the dropship sets down on Landfall (lot 5, 2026-12-20)', () => {
  const worlds = [1, 2, 7].map(
    s => [`seed ${s}`, tacticsFor('landfall', mapOf('landfall', 'ctf', s))] as const,
  );
  const drops = worlds.flatMap(([name, def]) => {
    const w = build(def);
    const points = pointsOf('landfall', w);
    return [0, 1].flatMap(team => [
      { w, team, spot: landingOf(w, team), name: `${name} zone ${team}` },
      ...points.map((p, i) => ({ w, team, spot: p.at, name: `${name} point ${i} ${team}` })),
    ]);
  });

  it.each(drops)(
    '$name: on dry sand, the squad out of the hull’s footprint on walkable floor',
    ({ w, team, spot }) => {
      const { at, yaw, places } = dropLanding(w, spot, team);
      expect(Math.hypot(at[0] - spot[0], at[2] - spot[2])).toBeLessThanOrEqual(21.01);
      expect(at[1]).toBeGreaterThanOrEqual(w.def.water! + DRY_BY);
      expect(places).toHaveLength(MAX_SIZE);
      for (const p of places) {
        expect(clearOf(at, yaw, p), `${p} under the ship at ${at}`).toBe(true);
        expect(p[1], `${p} in the water`).toBeGreaterThanOrEqual(w.def.water! + DRY_BY);
        expect(Math.abs(floorAt(w, p[0], p[2], at[1] + 1.5) - at[1])).toBeLessThan(1);
        const on = ashore(navOf(w), w, p);
        expect(on && Math.hypot(on[0] - p[0], on[2] - p[2]), `${p} off the floor`).toBeLessThan(
          0.5,
        );
      }
    },
  );
});
