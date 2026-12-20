// The landing zones (zone.ts, lot 4, 2026-12-20): Highline's LANDING metres from its base as
// before, Tranquility's out of the dome under open sky, on level floor, mirrored.
import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../src/shared/maps';
import { ashore, navOf } from '../../src/shared/nav';
import { build } from '../../src/shared/world';
import { tacticsOf } from './buildings/brushes';
import { tacticsFor } from './buildings/site/brushes';
import { LANDING, ZONE_FAR } from './data';
import { landingOf } from './reinforce';
import { openAt } from './zone';

describe('the landing zones', () => {
  it('keep Highline’s LANDING metres from its base, toward the other', () => {
    for (const def of [
      tacticsOf(MAPS.highline),
      tacticsFor('highline', mapOf('highline', 'ctf', 1)),
    ]) {
      const w = build(def);
      for (const team of [0, 1]) {
        const [mine, theirs] = [def.teams[team].base, def.teams[1 - team].base];
        const d = Math.hypot(theirs[0] - mine[0], theirs[2] - mine[2]);
        const v: [number, number, number] = [
          mine[0] + ((theirs[0] - mine[0]) * LANDING) / d,
          mine[1],
          mine[2] + ((theirs[2] - mine[2]) * LANDING) / d,
        ];
        expect(landingOf(w, team)).toEqual(ashore(navOf(w), w, v) ?? v);
      }
    }
  });

  it.each([
    ['hand-made', () => tacticsFor('tranquility', MAPS.tranquility)],
    ['seed 1', () => tacticsFor('tranquility', mapOf('tranquility', 'ctf', 1))],
    ['seed 9', () => tacticsFor('tranquility', mapOf('tranquility', 'ctf', 9))],
  ])('lie on %s under open sky, out of the dome, mirrored', (_, defOf) => {
    const def = defOf();
    const w = build(def);
    const [red, blue] = [0, 1].map(team => landingOf(w, team));
    for (const [team, z] of [
      [0, red],
      [1, blue],
    ] as const) {
      const base = def.teams[team].base;
      expect(openAt(w, z[0], z[1], z[2], 6)).toBe(true);
      expect(Math.hypot(z[0] - base[0], z[2] - base[2])).toBeLessThanOrEqual(ZONE_FAR);
      // Out toward the other base: off the dome (radius 22) round the flag.
      expect(Math.hypot(z[0] - base[0], z[2] - base[2])).toBeGreaterThan(22);
    }
    expect(blue[0]).toBeCloseTo(red[0], 6);
    expect(blue[2]).toBeCloseTo(280 - red[2], 6);
  });
});

describe('the landing zones on Landfall (lot 5, 2026-12-20)', () => {
  it.each([1, 2, 7])('lie on seed %s on dry open sand by each camp, mirrored', seed => {
    const def = tacticsFor('landfall', mapOf('landfall', 'ctf', seed));
    const w = build(def);
    const [red, blue] = [0, 1].map(team => landingOf(w, team));
    for (const [team, z] of [
      [0, red],
      [1, blue],
    ] as const) {
      const base = def.teams[team].base;
      expect(openAt(w, z[0], z[1], z[2], 3)).toBe(true);
      expect(z[1]).toBeGreaterThan(def.water! + 0.5);
      expect(Math.hypot(z[0] - base[0], z[2] - base[2])).toBeLessThanOrEqual(LANDING + 1);
    }
    expect(blue[0]).toBeCloseTo(red[0], 6);
    expect(blue[2]).toBeCloseTo(250 - red[2], 6);
  });
});
