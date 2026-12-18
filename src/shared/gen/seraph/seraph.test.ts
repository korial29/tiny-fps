import { describe, expect, it } from 'vitest';
import { problems } from '../../../../test/pickups';
import { MAIN, TERRITORIES } from '../../../client/conquest/data';
import { begin, rulesOf } from '../../../client/conquest/state';
import type { Conquest } from '../../../client/conquest/types';
import { ROLE } from '../../kit';
import { TEAM_TINT } from '../../map';
import { mapOf } from '../../maps';
import { SERAPH } from '../../seraph';
import { PERCH_BOX } from '../../seraph/camp';
import { RUIN_PIECES } from '../../seraph/ruins';
import type { Brush } from '../../world';
import { generated } from '..';
import { faults } from '../validate';
import { PALETTES } from './data';
import { seraphOf } from '.';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const maps = SEEDS.map(s => [s, generated('seraphfall', s)!] as const);
const ZED = 200;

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

/** The air moves of a seed's leaps: its gated passages. */
const gates = (def: (typeof maps)[number][1]) =>
  (def.routes ?? []).map(chains =>
    chains[0].legs.filter(l => l.k === 'leap' && (l.run || l.dash || l.double)),
  );

describe('a generated Seraphfall', () => {
  it('draws a map for every seed, the same one from the same seed, and a different one from another', () => {
    for (const [s, def] of maps) {
      expect(def, `seed ${s}`).toBeDefined();
      expect(def.remains, `seed ${s}`).toBeDefined();
    }
    expect(generated('seraphfall', 99)).toBe(generated('seraphfall', 99));
    // Drawn again from scratch, a seed gives an equal map: the host's and the clients' agree.
    expect(JSON.stringify(seraphOf(SEEDS[3]))).toBe(JSON.stringify(seraphOf(SEEDS[3])));
    const layouts = new Set(maps.map(([, d]) => JSON.stringify(d.remains!.pieces)));
    expect(layouts.size).toBe(SEEDS.length);
  });

  it('passes every seed as drawn: a failing one would give way to the next', () => {
    const fit = SEEDS.filter(s => {
      const d = seraphOf(s);
      return d && !faults(d).length;
    });
    expect(fit.length).toBe(SEEDS.length);
  });

  it('gives each lane a gated passage, and most seeds a wall-run or a second jump besides the sword', () => {
    let full = 0;
    for (const [s, def] of maps) {
      const g = gates(def);
      expect(
        g.map(l => l.length),
        `seed ${s}`,
      ).toEqual([1, 1, 1]);
      const kinds = new Set(
        g
          .flat()
          .map(l =>
            l.k === 'leap' && l.run ? 'run' : l.k === 'leap' && l.double ? 'double' : 'dash',
          ),
      );
      full += +(kinds.size >= 2);
    }
    expect(full).toBeGreaterThanOrEqual(95);
  });

  it('lays terraces beside the lanes: a shelf jumped onto from its stone, a pillar pulled up onto from the shelf', () => {
    let terraces = 0;
    for (const [s, def] of maps) {
      const shelves = def.remains!.pieces.filter(p => p.kind === 'terrace' && p.min[2] > 100);
      // Red's climbs (blue's are their mirrors), each the tops it lands on: the shelf's, the pillar's.
      const red = (def.jumps ?? []).slice(0, def.jumps!.length / 2);
      expect(red.length, `seed ${s}`).toBeGreaterThanOrEqual(2);
      expect(shelves.length, `seed ${s}`).toBe(2 * red.length);
      terraces += red.length;
      for (const { from, legs } of red) {
        const [low, high] = legs.filter(l => l.k === 'leap').map(l => l.y);
        // Three heights a terrace: the stone's, a hop over it, a jump and a pull up over that.
        expect(low - from[1], `seed ${s}`).toBeGreaterThanOrEqual(1.25 - 1e-9);
        expect(low - from[1], `seed ${s}`).toBeLessThanOrEqual(1.6);
        expect(high - low, `seed ${s}`).toBeGreaterThanOrEqual(2 - 1e-9);
        expect(high - low, `seed ${s}`).toBeLessThanOrEqual(2.4);
      }
    }
    expect(terraces / maps.length).toBeGreaterThan(3.5);
  });

  it('lays a nave on about a third of the seeds', () => {
    const naves = maps.filter(([, d]) => d.remains!.pieces.some(p => p.kind === 'islet')).length;
    expect(naves).toBeGreaterThan(20);
    expect(naves).toBeLessThan(46);
  });

  it("keeps the hand-made map's camps, ruins, crust and river, without its body, halo, heart and islets", () => {
    for (const [s, def] of maps.slice(0, 20)) {
      expect(
        def.teams.map(t => [t.base, t.spawns, t.rack, t.blade, t.rail, t.rifle, t.rocket]),
        `seed ${s}`,
      ).toEqual(
        SERAPH.teams.map(t => [t.base, t.spawns, t.rack, t.blade, t.rail, t.rifle, t.rocket]),
      );
      expect(def.teams.every(t => t.flak === undefined)).toBe(true);
      const kinds = new Set(def.remains!.pieces.map(p => p.kind));
      for (const k of ['rib', 'limb', 'vertebra', 'sinew', 'heart'] as const) {
        expect(kinds.has(k), `seed ${s}: ${k}`).toBe(false);
      }
      for (const p of [PERCH_BOX, ...RUIN_PIECES]) {
        expect(def.remains!.pieces).toContainEqual(p);
      }
      expect(def.floor).toBe(SERAPH.floor);
      expect(def.scenery).toBe('seraph');
    }
  });

  it('takes its light from one of the palettes, several over the seeds', () => {
    const used = new Set(maps.map(([, def]) => PALETTES.findIndex(p => p.sky === def.sky)));
    expect(used.has(-1)).toBe(false);
    expect(used.size).toBe(PALETTES.length);
    for (const [s, def] of maps) {
      expect(Math.hypot(...def.sun.dir), `seed ${s}`).toBeCloseTo(1, 9);
    }
  });

  it('mirrors every brush and pack across its centre line', () => {
    for (const [s, def] of maps.slice(0, 30)) {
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
      for (const l of [def.packs!, def.ammo!, def.cells!, def.vests!, def.rankPlates!]) {
        expect(l.map(p => key(flip(p))).sort(), `seed ${s}`).toEqual(l.map(key).sort());
      }
    }
  });

  it('keeps every piece apart: no box of one lane in another, a stone nowhere inside a stone', () => {
    for (const [s, def] of maps) {
      const solid = def.remains!.pieces.filter(p => p.kind !== 'crust');
      for (const [i, a] of solid.entries()) {
        for (const b of solid.slice(i + 1)) {
          const cut = [0, 1, 2].every(
            k => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
          );
          expect(cut, `seed ${s}: ${JSON.stringify([a, b])}`).toBe(false);
        }
      }
    }
  });

  it('stands its packs and racks on its own tops, clear of brushes', () => {
    for (const [s, def] of maps.slice(0, 25)) {
      expect(problems(def), `seed ${s}`).toEqual([]);
    }
  });

  it('draws a seed in about a tenth of a second at most', () => {
    const t = performance.now();
    for (const s of SEEDS.slice(0, 10)) {
      seraphOf(s + 1);
    }
    expect((performance.now() - t) / 10).toBeLessThan(100);
  });
});

describe('Seraphfall in the conquest', () => {
  it('plays the hand-made map on Ash Chapel, a map drawn from its seed on the other territories', () => {
    const c = begin(ROLE.NINJA, 3, 5);
    const region = TERRITORIES.filter(t => t.region === 'seraphfall');
    expect(region.length).toBeGreaterThan(1);
    for (const t of region) {
      const f: Conquest = {
        ...c,
        phase: 'fight',
        pending: { territory: t.id, kind: 'attack', mode: 'ctf' },
      };
      const r = rulesOf(f)!;
      const def = mapOf(r.map, r.mode, r.seed);
      if (MAIN.has(t.id)) {
        expect(t.id).toBe('ash-chapel');
        expect(def).toBe(SERAPH);
      } else {
        expect(def, t.id).toBe(generated('seraphfall', r.seed!));
        expect(def.remains, t.id).toBeDefined();
      }
    }
  });
});
