// The landing's trees and undergrowth (flora.ts, the user, 2026-12-21): on the hill where the
// fight does not go. Each palm's trunk solid, none in a gully, on a leg, by a spawn or a pickup;
// none blinds a gun to the beach or hides what it would see.
import { describe, expect, it } from 'vitest';
import { BUNKERS, GULLIES, GULLY, POST } from './frame';
import { gy } from './ground';
import { BEACHHEAD, GROVE } from './level';
import { PALMS, PLANTS, sight } from './flora';
import { CP } from './works';

const points = () =>
  [
    ...BEACHHEAD.teams.flatMap(t => [
      t.base,
      ...t.spawns,
      ...[t.rack, t.blade, t.rifle, t.rail, t.flak, t.rocket].filter(p => !!p),
    ]),
    ...(BEACHHEAD.packs ?? []),
    ...(BEACHHEAD.ammo ?? []),
    ...(BEACHHEAD.cells ?? []),
    ...(BEACHHEAD.vests ?? []),
  ].map(p => [p[0], p[2]]);

describe("the landing's trees and undergrowth", () => {
  it('plants palms and undergrowth on the hill', () => {
    expect(GROVE.palms.length).toBeGreaterThan(40);
    expect(GROVE.plants.length).toBeGreaterThan(200);
  });
  it('makes each palm trunk solid', () => {
    for (const [x, z] of GROVE.palms) {
      const g = gy(x, z);
      expect(
        BEACHHEAD.brushes.some(
          b => b.min[0] <= x && b.max[0] >= x && b.min[2] <= z && b.max[2] >= z && b.max[1] > g + 3,
        ),
      ).toBe(true);
    }
  });
  it('keeps out of the gullies, the bunkers, the command post and off every spawn, rack and pickup', () => {
    for (const [x, z] of [...GROVE.palms, ...GROVE.plants]) {
      if (x < GULLY.to) {
        for (const g of GULLIES) {
          expect(Math.abs(z - g)).toBeGreaterThan(GULLY.half + GULLY.wall);
        }
      }
      for (const [bx, bz] of BUNKERS) {
        expect(Math.hypot(x - bx, z - bz)).toBeGreaterThan(12);
      }
      expect(Math.hypot(x - POST[0], z - POST[1])).toBeGreaterThan(CP.ring + 4);
      for (const [px, pz] of points()) {
        expect(Math.hypot(x - px, z - pz)).toBeGreaterThan(3.5);
      }
    }
  });
  it('leaves every gun its view of the beach and hides nothing it sees', () => {
    for (const [x, z, , , size] of GROVE.palms) {
      expect(sight(x, z, PALMS.high * size)).toBe(true);
    }
    for (const [x, z] of GROVE.plants) {
      expect(sight(x, z, PLANTS.high)).toBe(true);
    }
  });
});
