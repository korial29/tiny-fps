import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../../test/pilot';
import { problems } from '../../../../test/pickups';
import { fly } from '../../../../test/routes';
import { PLAYER_R } from '../../constants/core';
import { BASE } from '../../highline/constants';
import { TEAM_TINT, HIGHLINE } from '../../map';
import { mapOf } from '../../maps';
import { Room } from '../../room';
import { TEX } from '../../types';
import { build } from '../../world';
import type { Brush, WorldDef } from '../../world';
import { generated } from '..';
import { faults } from '../validate';
import { PALETTES } from './data';
import { draws } from '../random';
import { plan } from './plan';
import { highlineOf } from '.';

/** The seeds the tests draw: a hundred of them. */
const SEEDS = Array.from({ length: 100 }, (_, k) => 1 + k * 7919);
const maps = SEEDS.map(s => [s, generated('highline', s)!] as const);
/** A generated map's length: twice its centre line, where the plaza's middle is. */
const lengthOf = (def: WorldDef) => Math.max(...def.brushes.map(b => b.max[2]));

const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side &&
  (a.tint === b.tint ||
    (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
    (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]));

describe('a generated Highline', () => {
  it('draws a map for every seed, the same one from the same seed, and a different one from another', () => {
    for (const [s, def] of maps) {
      expect(def, `seed ${s}`).toBeDefined();
    }
    // Kept: the room and the client asking for it get the same object.
    expect(generated('highline', 99)).toBe(generated('highline', 99));
    // Drawn again from scratch, a seed gives an equal map: the host's and the clients' agree.
    expect(highlineOf(SEEDS[3])).toEqual(highlineOf(SEEDS[3]));
    const tags = new Set(maps.map(([, d]) => JSON.stringify(d.brushes.slice(0, 6))));
    expect(tags.size).toBeGreaterThan(90);
  });

  it('passes most seeds as drawn: a failing one gives way to the next', () => {
    const fit = SEEDS.filter(s => {
      const d = highlineOf(s);
      return d && !faults(d).length;
    });
    expect(fit.length).toBeGreaterThanOrEqual(70);
  });

  it('is smaller than Highline, with fewer buildings', () => {
    /** The buildings: brushes from the street up, 8 m wide at least each way. */
    const tall = (def: WorldDef) =>
      def.brushes.filter(
        b => b.min[1] === BASE && b.max[0] - b.min[0] >= 8 && b.max[2] - b.min[2] >= 8,
      ).length;
    for (const [s, def] of maps) {
      const xs = def.brushes.map(b => b.max[0]);
      expect(lengthOf(def), `seed ${s}`).toBeLessThan(240);
      expect(Math.max(...xs), `seed ${s}`).toBeLessThan(94);
      expect(tall(def), `seed ${s}`).toBeLessThan(tall(HIGHLINE));
    }
  });

  it('takes its light from one of the palettes, several over the seeds, and keeps the team colours', () => {
    const used = new Set(maps.map(([, def]) => PALETTES.findIndex(p => p.sky === def.sky)));
    expect(used.has(-1)).toBe(false);
    expect(used.size).toBeGreaterThanOrEqual(5);
    for (const [s, def] of maps) {
      const paint = def.brushes.filter(b => b.top === TEX.PAINT && TEAM_TINT.includes(b.tint!));
      expect(paint.length, `seed ${s}`).toBeGreaterThan(0);
    }
  });

  it("paints every team-coloured brush on blue's half blue, and red's red", () => {
    const [RED, BLUE] = TEAM_TINT;
    for (const [s, def] of maps) {
      const zed = lengthOf(def) / 2;
      for (const b of def.brushes.filter(b => b.tint === RED || b.tint === BLUE)) {
        const blue = b.max[2] <= zed;
        expect(b.tint, `seed ${s}: ${JSON.stringify([b.min, b.max])}`).toBe(blue ? BLUE : RED);
      }
    }
  });

  it('mirrors every brush, base, spawn, rack and pack across its centre line', () => {
    for (const [s, def] of maps) {
      const zed = lengthOf(def);
      expect(Math.min(...def.brushes.map(b => b.min[2])), `seed ${s}`).toBe(0);
      for (const [i, b] of def.brushes.entries()) {
        const t: Brush = {
          ...b,
          min: [b.min[0], b.min[1], zed - b.max[2]],
          max: [b.max[0], b.max[1], zed - b.min[2]],
        };
        expect(
          def.brushes.some(c => same(c, t)),
          `seed ${s}, brush ${i}`,
        ).toBe(true);
      }
      const [red, blue] = def.teams;
      const flip = ([x, y, z]: number[]) => [x, y, zed - z];
      expect(blue.base).toEqual(flip(red.base));
      for (const k of ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const) {
        expect(blue[k], `seed ${s}, ${k}`).toEqual(flip(red[k]!));
      }
      expect(blue.spawns).toEqual(
        red.spawns.map(([x, y, z, yaw]) => [x, y, zed - z, yaw + Math.PI]),
      );
      for (const l of [def.packs!, def.ammo!, def.cells!, def.vests!]) {
        const key = (p: number[]) => p.map(v => v.toFixed(6)).join();
        expect(l.map(p => key(flip(p))).sort(), `seed ${s}`).toEqual(l.map(key).sort());
      }
    }
  });

  it('keeps brushes out of each other, and leaves no crack a body would stand stuck in', () => {
    for (const [s, { brushes }] of maps) {
      for (const [i, a] of brushes.entries()) {
        for (const [j, b] of brushes.entries()) {
          if (j <= i) {
            continue;
          }
          const overlap = [0, 1, 2].every(
            k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9,
          );
          expect(overlap, `seed ${s}: brushes ${i} and ${j}`).toBe(false);
          // Side by side on x or z over more than a step, with less than a body between them.
          for (const [x, y] of [
            [0, 2],
            [2, 0],
          ]) {
            const gap = Math.max(a.min[x] - b.max[x], b.min[x] - a.max[x]);
            const [lo, hi] = [Math.max(a.min[y], b.min[y]), Math.min(a.max[y], b.max[y])];
            const [y0, y1] = [Math.max(a.min[1], b.min[1]), Math.min(a.max[1], b.max[1])];
            if (gap < 1e-9 || gap > 2 * PLAYER_R + 0.1 || hi - lo < 1e-9 || y1 - y0 < 0.5) {
              continue;
            }
            // Another brush standing in the slot (the next step of a stair) fills it.
            const from = Math.min(a.max[x], b.max[x]);
            const filled = brushes.some(
              (c, k) =>
                k !== i &&
                k !== j &&
                c.min[x] < from + gap &&
                c.max[x] > from &&
                c.min[y] < hi &&
                c.max[y] > lo &&
                c.min[1] < y1 &&
                c.max[1] > y0,
            );
            expect(filled, `seed ${s}: a ${gap} m crack between brushes ${i} and ${j}`).toBe(true);
          }
        }
      }
    }
  });

  it('stands its racks and packs on tops clear of brushes, and gives each team the six racks', () => {
    for (const [s, def] of maps) {
      expect(problems(def), `seed ${s}`).toEqual([]);
      for (const team of def.teams) {
        for (const k of ['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket'] as const) {
          expect(team[k], `seed ${s}, ${k}`).toBeDefined();
        }
      }
    }
  });

  it('takes the bots from every spawn to the other flag and home on its mesh', () => {
    for (const [s, def] of maps) {
      expect(faults(def), `seed ${s}`).toEqual([]);
    }
  });

  it('draws climbing jumps onto higher roofs and terraces with painted decks, over the seeds', () => {
    let climbs = 0;
    let slabs = 0;
    let decks = 0;
    for (const [s, def] of maps) {
      for (const b of def.brushes) {
        const h = b.max[1] - b.min[1];
        slabs += b.top === TEX.CONCRETE && b.side === TEX.CONCRETE && h > 1.19 && h < 1.51 ? 1 : 0;
        decks += b.top === TEX.STEEL && b.side === TEX.PAINT ? 1 : 0;
      }
      const p = plan(draws(s));
      climbs += p ? p.links.filter(l => l.kind === 'climb').length : 0;
    }
    expect(climbs).toBeGreaterThan(20);
    expect(slabs).toBeGreaterThan(100);
    expect(decks).toBeGreaterThan(50);
  });

  it("flies every jump with the real physics: a marine's run and jump lands on the far roof", () => {
    let n = 0;
    for (const [s, def] of maps) {
      const w = build(def);
      for (const [k, { from, legs }] of (def.jumps ?? []).entries()) {
        const l = legs[0];
        const sim = new Sim({ ...Sim.at(w).p }, w).put(...from);
        if (l.k === 'leap') {
          sim.p.yaw = toward(from[0], from[2], l.at[0], l.at[1]);
        }
        const f = fly(sim, legs);
        expect(f.ok, `seed ${s}, jump ${k} from ${from}: ${JSON.stringify(f.failed)}`).toBe(true);
        n++;
      }
    }
    expect(n).toBeGreaterThan(50);
  });
});

describe('mapOf with a seed', () => {
  it('draws Highline from the seed, and keeps a key with no generator hand-made', () => {
    const s = SEEDS[5];
    expect(mapOf('highline', 'ctf', s)).toBe(generated('highline', s));
    expect(mapOf('highline', 'ctf')).toBe(HIGHLINE);
    // Every map has its generator now (Seraphfall the last, gen/seraph/): an unknown key has none.
    expect(mapOf('nowhere', 'ctf', s)).toBe(HIGHLINE);
  });

  it("builds a room on the seed's map, and tells the seed in the roster", () => {
    const s = SEEDS[7];
    const room = new Room({ map: 'highline', seed: s });
    expect(room.world.def).toBe(mapOf('highline', 'ctf', s));
    const said: string[] = [];
    const c = { send: (d: string | ArrayBuffer) => typeof d === 'string' && said.push(d) };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'a' }));
    const roster = said
      .map(d => JSON.parse(d) as { t: string; seed?: number })
      .find(m => m.t === 'roster');
    expect(roster?.seed).toBe(s);
  });
});
