// The landing's dune and what grows on it (flora.ts, the user, 2026-12-21): clumps of palms toward
// the crest and the rear, each mass solid, ferns in clumps with gaps between, grass patches toward
// the top. None in a gully, on a leg, by a bunker, a spawn or a pickup; none in a gun's fire lanes.
import { describe, expect, it } from 'vitest';
import { BUNKERS, GULLIES, GULLY, POST } from './frame';
import { gy } from './ground';
import { BEACHHEAD, GROVE } from './level';
import { CLUMPS, FERNS, FLORA, TREES, TURF, lanes, massAt, turfAt } from './flora';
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

describe("the landing's dune", () => {
  it('grows fern clumps over the dune and a few clumps of palms toward its crest and rear', () => {
    expect(GROVE.ferns.length).toBeGreaterThan(300);
    expect(GROVE.clumps.length).toBeGreaterThanOrEqual(4);
    expect(GROVE.palms.length).toBeGreaterThanOrEqual(GROVE.clumps.length * 2);
    for (const [x] of GROVE.clumps) {
      expect(x).toBeGreaterThan(CLUMPS.from);
    }
  });
  it('leaves gaps between the fern clumps', () => {
    // On a 4 m lattice over the open dune, a good share of the squares hold no fern.
    let [bare, all] = [0, 0];
    for (let x = FLORA.from + 2; x < FLORA.to; x += 4) {
      for (let z = 6; z < 116; z += 4) {
        all++;
        bare += +!GROVE.ferns.some(([u, v]) => Math.abs(u - x) < 2 && Math.abs(v - z) < 2);
      }
    }
    expect(bare / all).toBeGreaterThan(0.35);
  });
  it('makes each mass of leaves solid, its palms in it', () => {
    for (const c of GROVE.clumps) {
      const [x, z] = c;
      const g = gy(x, z);
      expect(
        BEACHHEAD.brushes.some(
          b =>
            b.min[0] <= x &&
            b.max[0] >= x &&
            b.min[2] <= z &&
            b.max[2] >= z &&
            b.max[1] > g + massAt(c, x, z) * 0.5,
        ),
      ).toBe(true);
    }
    for (const [x, z] of GROVE.palms) {
      expect(GROVE.clumps.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)).toBe(true);
    }
  });
  it('keeps out of the gullies, the bunkers, the command post and off every spawn, rack and pickup', () => {
    const tall = [
      ...GROVE.clumps.map(([x, z, r]) => [x, z, r]),
      ...GROVE.palms.map(([x, z]) => [x, z, 0]),
    ];
    const low = GROVE.ferns.map(([x, z]) => [x, z, 0]);
    for (const [list, wide] of [
      [tall, GULLY.half + GULLY.wall],
      [low, GULLY.half + 1.5],
    ] as const) {
      for (const [x, z, r] of list) {
        if (x - r < GULLY.to) {
          for (const g of GULLIES) {
            expect(Math.abs(z - g) - r).toBeGreaterThan(wide);
          }
        }
        for (const [bx, bz] of BUNKERS) {
          expect(Math.hypot(x - bx, z - bz) - r).toBeGreaterThan(12);
        }
        expect(Math.hypot(x - POST[0], z - POST[1]) - r).toBeGreaterThan(CP.ring + 4);
        for (const [px, pz] of points()) {
          expect(Math.hypot(x - px, z - pz) - r).toBeGreaterThan(3.5);
        }
      }
    }
  });
  it("leaves every gun's fire lanes onto the beach open", () => {
    for (const c of GROVE.clumps) {
      for (let a = 0; a < 16; a++) {
        for (const q of [0, 0.5, 0.95]) {
          const [x, z] = [c[0] + q * c[2] * Math.cos(a * 0.4), c[1] + q * c[2] * Math.sin(a * 0.4)];
          expect(lanes(x, z, massAt(c, x, z))).toBe(true);
        }
      }
    }
    for (const [x, z, size] of GROVE.palms) {
      expect(lanes(x, z, TREES.high * size)).toBe(true);
    }
    for (const [x, z] of GROVE.ferns) {
      expect(lanes(x, z, FERNS.high)).toBe(true);
    }
  });
  it('puts grass in patches toward the top only', () => {
    expect(turfAt(TURF.from - 1, 60)).toBe(0);
    let grass = 0;
    for (let z = 2; z < 118; z += 2) {
      grass += +(turfAt(150, z) > 0.5);
    }
    expect(grass).toBeGreaterThan(5);
    expect(grass).toBeLessThan(45);
  });
});
