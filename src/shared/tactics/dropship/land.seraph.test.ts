// Where the dropship sets down on Seraphfall (the Seraphfall lot, 2026-12-20): each side's zone on
// its perch, either flank (A, C) on Hell's crust, the squad out on stone, its flight in and out through
// nothing of the map: its floors, the chains to Heaven, the bodies drawn in the void (seraph.ts).
import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../maps';
import { ashore, navOf } from '../../nav';
import { floorAt } from '../../physics/collision';
import { METAL } from '../../seraph/constants';
import { LEVEL, PERCH } from '../../seraph/frame';
import { build, ownOf } from '../../world';
import { tacticsFor } from '../buildings/site/brushes';
import { MAX_SIZE } from '../data';
import { pointsOf } from '../points';
import { ROLES, landingOf } from '../reinforce';
import { FLIGHT } from './data';
import { clearOf, dropLanding } from './land';
import { flightHit } from './seraph';

describe('where the dropship sets down on Seraphfall', () => {
  const worlds = [
    ['hand-made', tacticsFor('seraphfall', MAPS.seraphfall)],
    ['seed 4', tacticsFor('seraphfall', mapOf('seraphfall', 'ctf', 4))],
    ['seed 1', tacticsFor('seraphfall', mapOf('seraphfall', 'ctf', 1))],
  ] as const;
  const drops = worlds.flatMap(([name, def]) => {
    const w = build(def);
    const flanks = pointsOf('seraphfall', w).flatMap((p, i) =>
      ROLES[i] === 'flank' ? [[i, p.at] as const] : [],
    );
    return [0, 1].flatMap(team => [
      { w, team, spot: landingOf(w, team), name: `${name} zone ${team}` },
      ...flanks.map(([i, spot]) => ({ w, team, spot, name: `${name} flank ${'ABC'[i]} ${team}` })),
    ]);
  });

  it.each(drops)(
    '$name: on stone, its flight clear, the squad out of the hull’s footprint on walkable floor',
    ({ w, team, spot }) => {
      const { at, yaw, places } = dropLanding(w, spot, team);
      expect(Math.hypot(at[0] - spot[0], at[2] - spot[2])).toBeLessThanOrEqual(21.01);
      // On stone, not a chain's iron; its way in and out through nothing of the map.
      const under = w.def.brushes.filter(
        b =>
          Math.abs(b.max[1] - at[1]) < 0.05 &&
          b.min[0] <= at[0] + 2 &&
          at[0] - 2 <= b.max[0] &&
          b.min[2] <= at[2] + 2 &&
          at[2] - 2 <= b.max[2],
      );
      expect(under.length, `${at}`).toBeGreaterThan(0);
      // The map's own (the helipad's deck is iron of its own).
      const own = new Set(ownOf(w.def).brushes);
      expect(under.filter(b => own.has(b) && b.top === METAL)).toEqual([]);
      expect(flightHit(w, at, yaw)).toBeUndefined();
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

  it.each(worlds)('%s: the zones on the perches, the flight in over the map', (_, def) => {
    const w = build(def);
    for (const team of [0, 1]) {
      const [x, y, z] = landingOf(w, team);
      expect(y).toBe(LEVEL.perch);
      expect(x).toBeGreaterThan(PERCH.x[0]);
      expect(x).toBeLessThan(PERCH.x[1]);
      const mz = team === 0 ? z : 200 - z;
      expect(mz).toBeGreaterThanOrEqual(PERCH.z[0]);
      expect(mz).toBeLessThanOrEqual(PERCH.z[1]);
    }
    // Nothing a body stands on or bumps into reaches the ship's way in: the walls at the map's
    // edges aside (their sky over the play area), every top under the perch's FLIGHT.HIGH.
    const tops = def.brushes.filter(b => b.max[1] < 59).map(b => b.max[1]);
    expect(Math.max(...tops)).toBeLessThan(LEVEL.perch + FLIGHT.HIGH);
  });
});
