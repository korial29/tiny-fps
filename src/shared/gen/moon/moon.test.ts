import { describe, expect, it } from 'vitest';
import { problems } from '../../../../test/pickups';
import { MAIN, TERRITORIES } from '../../../client/conquest/data';
import { begin, rulesOf } from '../../../client/conquest/state';
import type { Conquest } from '../../../client/conquest/types';
import { ROLE } from '../../kit';
import { TEAM_TINT } from '../../map';
import { mapOf } from '../../maps';
import { MOON, MOON_SURVIVAL } from '../../moon';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import { generated } from '..';
import { faults } from '../validate';
import { DOOR, PALETTES, RELIEF_FLOOR, ROCK_HOME } from './data';
import { crackLength } from './field';
import { moonOf } from '.';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const maps = SEEDS.map(s => [s, generated('tranquility', s)!] as const);
const ZED = 280;

const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side &&
  !!a.ghost === !!b.ghost &&
  (a.tint === b.tint ||
    (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
    (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]));

describe('a generated Tranquility', () => {
  it('draws a map for every seed, the same one from the same seed, and a different one from another', () => {
    for (const [s, def] of maps) {
      expect(def, `seed ${s}`).toBeDefined();
    }
    expect(generated('tranquility', 99)).toBe(generated('tranquility', 99));
    // Drawn again from scratch, a seed gives an equal map: the host's and the clients' agree.
    expect(JSON.stringify(moonOf(SEEDS[3]))).toBe(JSON.stringify(moonOf(SEEDS[3])));
    // The crossings and the field's relief differ seed to seed.
    const layouts = new Set(maps.map(([, d]) => JSON.stringify(d.routes!.map(r => r[0].legs))));
    expect(layouts.size).toBeGreaterThan(95);
    // Read at three places of the field: since the rock shelves (2026-12-18) stand on level ground,
    // one place alone is level on more seeds (49 of 100 differed there, 62 before).
    const heights = new Set(
      maps.map(([, d]) =>
        [
          [60, 180],
          [30, 170],
          [130, 185],
        ]
          .map(([x, z]) => d.relief!.at(x, z).toFixed(3))
          .join(),
      ),
    );
    expect(heights.size).toBeGreaterThan(90);
  });

  it('gives no seed an empty field: a crater and a relief score of 100 or nearly, the scenery its own scatter', () => {
    // The score (gen/moon/index.ts relief()): 4 a metre of the field's craters' radii, 1 a metre of its cracks, red's half.
    const scores = maps.map(([s, def]) => {
      const radii = def.crater!.bowls.filter(b => b[4]).reduce((t, b) => t + b[2], 0) / 2;
      expect(radii, `seed ${s}`).toBeGreaterThanOrEqual(8);
      expect(def.crater!.rift.spec.cracks.length, `seed ${s}`).toBeGreaterThan(0);
      return 4 * radii + crackLength(def.crater!.rift.spec.cracks);
    });
    expect(Math.min(...scores)).toBeGreaterThanOrEqual(0.9 * RELIEF_FLOOR);
    expect(scores.filter(v => v >= RELIEF_FLOOR).length).toBeGreaterThanOrEqual(98);
    const scatters = new Set(maps.map(([, d]) => d.crater!.scatter));
    expect(scatters.size).toBeGreaterThan(90);
  });

  it('gives every seed rock shelves in tiers off the lanes: a low top, a ledge over 3 m, a perch on most', () => {
    let perched = 0;
    for (const [s, def] of maps) {
      // Red's climbs (blue's are their mirrors): the tops each leap lands on, low to high.
      const red = (def.jumps ?? []).filter((_, i) => i % 2 === 0);
      expect(red.length, `seed ${s}`).toBeGreaterThanOrEqual(1);
      const tops = red.map(j => j.legs.map(l => l.y));
      // Over the floor: a top a jump reaches (under the 2.45 m a jump rises) and one over 3 m.
      expect(Math.min(...tops.map(t => t[0])), `seed ${s}`).toBeLessThan(2.2);
      expect(Math.max(...tops.flat()), `seed ${s}`).toBeGreaterThan(3.2);
      for (const t of tops) {
        // Each tier jumped onto from the one below: no rise past what a jump and a pull up make.
        t.slice(1).forEach((y, i) => expect(y - t[i], `seed ${s}`).toBeLessThanOrEqual(2.2));
      }
      perched += tops.some(t => t.length > 2) ? 1 : 0;
      // Each mesa a ghost the scenery draws as a rock pillar, mirrored across the centre line.
      const mesas = def.crater!.pillars.filter(([, z0]) => z0 > 148);
      expect(mesas.length, `seed ${s}`).toBe(tops.flat().length);
    }
    expect(perched).toBeGreaterThanOrEqual(70);
  });

  it("keeps the boulders off the domes' doors, where the spawns and flags are", () => {
    for (const [s, def] of maps) {
      for (const k of def.crater!.crags) {
        expect(Math.hypot(k.at[0] - DOOR[0], k.at[2] - DOOR[1]), `seed ${s}`).toBeGreaterThan(
          ROCK_HOME,
        );
      }
    }
  });

  it('passes nearly every seed as drawn: a failing one gives way to the next', () => {
    const fit = SEEDS.filter(s => {
      const d = moonOf(s);
      return d && !faults(d).length;
    });
    expect(fit.length).toBeGreaterThanOrEqual(98);
  });

  it("keeps the hand-made map's bases, domes and crater wall, without its ships and station", () => {
    for (const [s, def] of maps.slice(0, 10)) {
      expect(def.teams, `seed ${s}`).toBe(MOON.teams);
      expect(def.relief!.bound).toEqual(MOON.relief!.bound);
      expect(def.ships, `seed ${s}`).toEqual(MOON_SURVIVAL.ships);
      // Out of the arena, the hand-made relief.
      for (const [x, z] of [
        [-40, 140],
        [200, 60],
        [80, 330],
      ]) {
        expect(def.relief!.at(x, z)).toBeCloseTo(MOON.relief!.at(x, z), 6);
      }
    }
  });

  it('takes its light from one of the palettes, several over the seeds, and keeps the team colours', () => {
    const used = new Set(maps.map(([, def]) => PALETTES.findIndex(p => p.sky === def.sky)));
    expect(used.has(-1)).toBe(false);
    expect(used.size).toBeGreaterThanOrEqual(5);
    for (const [s, def] of maps) {
      expect(Math.hypot(...def.sun.dir), `seed ${s}`).toBeCloseTo(1, 9);
      expect(def.tints, `seed ${s}`).toEqual([def.crater!.regolith]);
      const paint = def.brushes.filter(b => b.top === TEX.PAINT && TEAM_TINT.includes(b.tint!));
      expect(paint.length, `seed ${s}`).toBeGreaterThan(0);
    }
  });

  it("paints every team-coloured brush on blue's half blue, and red's red", () => {
    const [RED, BLUE] = TEAM_TINT;
    for (const [s, def] of maps) {
      for (const b of def.brushes.filter(b => b.tint === RED || b.tint === BLUE)) {
        const blue = b.max[2] <= ZED / 2;
        expect(b.tint, `seed ${s}: ${JSON.stringify([b.min, b.max])}`).toBe(blue ? BLUE : RED);
      }
    }
  });

  it('mirrors every brush, base, spawn, rack and pack and its relief across its centre line', () => {
    for (const [s, def] of maps) {
      for (const [i, b] of def.brushes.entries()) {
        const t: Brush = {
          ...b,
          min: [b.min[0], b.min[1], ZED - b.max[2]],
          max: [b.max[0], b.max[1], ZED - b.min[2]],
        };
        expect(
          def.brushes.some(c => same(c, t)),
          `seed ${s}, brush ${i}`,
        ).toBe(true);
      }
      const flip = ([x, y, z]: number[]) => [x, y, ZED - z];
      const key = (p: number[]) => p.map(v => v.toFixed(6)).join();
      for (const l of [def.packs!, def.ammo!, def.cells!, def.vests!]) {
        expect(l.map(p => key(flip(p))).sort(), `seed ${s}`).toEqual(l.map(key).sort());
      }
      for (const [x, z] of [
        [30, 170],
        [80, 190],
        [131, 158],
      ]) {
        expect(def.relief!.at(x, ZED - z), `seed ${s}`).toBe(def.relief!.at(x, z));
      }
    }
  });

  it('stands its racks and packs on tops clear of brushes, and gives each team the six racks', () => {
    for (const [s, def] of maps.slice(0, 25)) {
      expect(problems(def), `seed ${s}`).toEqual([]);
      for (const team of def.teams) {
        for (const k of ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const) {
          expect(team[k], `seed ${s}, ${k}`).toBeDefined();
        }
      }
    }
  });
});

describe('Tranquility in the conquest', () => {
  it('plays the hand-made map on Dust Basin, a map drawn from its seed on the other territories', () => {
    const c = begin(ROLE.MARINE, 3, 5);
    const moon = TERRITORIES.filter(t => t.region === 'tranquility');
    expect(moon.length).toBeGreaterThan(1);
    for (const t of moon) {
      for (const mode of ['ctf', 'survival'] as const) {
        const f: Conquest = {
          ...c,
          phase: 'fight',
          pending: { territory: t.id, kind: 'attack', mode },
        };
        const r = rulesOf(f)!;
        const def = mapOf(r.map, r.mode, r.seed);
        if (MAIN.has(t.id)) {
          expect(t.id).toBe('dust-basin');
          expect(def).toBe(mode === 'ctf' ? MOON : MOON_SURVIVAL);
        } else {
          expect(def, t.id).toBe(generated('tranquility', r.seed!));
        }
      }
    }
  });
});
