// Seraphfall's grey box (docs/SERAPH.md): the def, its symmetry, its camps and its pickups. The
// passages are flown in seraph/*.test.ts.
import { describe, expect, it } from 'vitest';
import { problems } from '../../test/pickups';
import { palette, MAX_TINTS } from '../client/render';
import { FLAG_H, FLAG_REACH, PLAYER_H, PLAYER_R } from './constants/core';
import { PACK_BITS } from './constants/guns';
import { TEAM_TINT } from './map';
import { MAPS } from './maps';
import { navOf, path } from './nav';
import { move, spawn } from './physics';
import { fills, LINE_FILLS } from './seraph/fill';
import { WALLS } from './seraph/ruins';
import { flipPoint, on } from './seraph/boxes';
import { ISLETS } from './seraph/hell';
import { KEY as MAP_KEY, LAYOUT, LEVEL, MID, RIVER, SERAPH, WING, ZED } from './seraph';
import { TEX } from './types';
import { build } from './world';
import type { Brush, Spawn } from './world';

type Vec3 = [number, number, number];

const world = build(SERAPH);
const { brushes, teams } = SERAPH;
// The body's pieces carry their kind's tint; the walls at the map's edges have none. All are ghosts: the
// sculpture is drawn over the pieces (src/client/seraph/).
const solid = brushes.filter(b => b.tint);
const twin = (b: Brush): Brush => ({
  ...b,
  min: [b.min[0], b.min[1], ZED - b.max[2]],
  max: [b.max[0], b.max[1], ZED - b.min[2]],
});
const same = (a: Brush, b: Brush) =>
  [0, 1, 2].every(
    k => Math.abs(a.min[k] - b.min[k]) < 1e-9 && Math.abs(a.max[k] - b.max[k]) < 1e-9,
  ) &&
  a.top === b.top &&
  a.side === b.side &&
  a.ghost === b.ghost;
const tinted = (a: Brush, b: Brush) =>
  a.tint === b.tint ||
  (a.tint === TEAM_TINT[0] && b.tint === TEAM_TINT[1]) ||
  (a.tint === TEAM_TINT[1] && b.tint === TEAM_TINT[0]);
/** Whether the brush meets the open box of the standing cylinder at (x, z) from y to y + h. */
const meets = (b: Brush, x: number, y: number, z: number, h: number) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;
const flipped = ([x, y, z]: number[]) => [x, y, ZED - z];
/** Whether (x, z) is inside the brush's footprint. */
const within = (b: Brush, x: number, z: number) =>
  b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2];

describe('SERAPHFALL', () => {
  it('is a map of the menu, named, with its tag and its lore', () => {
    expect(MAPS[MAP_KEY]).toBe(SERAPH);
    expect(SERAPH.name).toBe('Seraphfall');
    expect(SERAPH.tag).toBe('A fallen angel in chains');
    expect(SERAPH.lore!.length).toBeGreaterThan(80);
    expect(SERAPH.scenery).toBe('seraph');
  });

  it('has brushes with min below max, known textures and tints the palette holds', () => {
    expect(brushes.length).toBeGreaterThan(60);
    // 497 since the walls run along took steps under their drawn vanes and blades (seraph/raise.ts)
    // (the user, 2026-12-11: collision under the drawn wall vanes); 545 with the sanctuary's ruins
    // round the camps (seraph/ruins.ts, the user, 2026-12-15).
    expect(brushes.length).toBeLessThan(560);
    const tex: number[] = Object.values(TEX);
    for (const [i, b] of brushes.entries()) {
      for (let a = 0; a < 3; a++) {
        expect(b.min[a], `brush ${i}, axis ${a}`).toBeLessThan(b.max[a]);
      }
      expect(tex).toContain(b.top);
      expect(tex).toContain(b.side);
      expect(b.tint?.every(c => c >= 0 && c <= 1) ?? true).toBe(true);
    }
    expect(palette(world).length).toBeLessThanOrEqual(MAX_TINTS);
  });

  it('lists every drawn box in LAYOUT with its kind, and nothing else', () => {
    // The walls run along (the Quill's, the Pinion, the crest) are raised to their drawn vanes
    // (seraph/raise.ts): their brushes are steps over their span, from their foot to over their
    // top, and past their ends. Every other piece is one brush, its box.
    const walls = LAYOUT.filter(
      p => (p.kind == 'feather' || p.kind == 'halo' || p.kind == 'rib') && p.max[1] - p.min[1] > 2,
    );
    expect(walls).toHaveLength(11);
    const exact = solid.filter(b =>
      LAYOUT.some(
        p =>
          !walls.includes(p) &&
          p.min.every((v, k) => v === b.min[k]) &&
          p.max.every((v, k) => v === b.max[k]),
      ),
    );
    expect(exact).toHaveLength(LAYOUT.length - walls.length);
    const steps = solid.filter(b => !exact.includes(b));
    for (const p of walls) {
      const t = p.max[0] - p.min[0] < p.max[2] - p.min[2] ? 0 : 2;
      const l = 2 - t;
      const mine = steps
        .filter(b => b.min[t] === p.min[t] && b.max[t] === p.max[t])
        .filter(b => b.min[l] >= p.min[l] && b.max[l] <= p.max[l])
        .sort((a, b) => a.min[l] - b.min[l]);
      let at = p.min[l];
      for (const b of mine) {
        expect(b.min[l], `${p.kind} at ${p.min}: a gap at ${at}`).toBe(at);
        expect(b.min[1]).toBe(p.min[1]);
        expect(b.max[1]).toBeGreaterThanOrEqual(p.max[1]);
        at = b.max[l];
      }
      expect(at, `${p.kind} at ${p.min}`).toBe(p.max[l]);
    }
    for (const b of steps) {
      expect(
        walls.some(p => [0, 1, 2].every(k => b.min[k] >= p.min[k] - 4 && b.max[k] <= p.max[k] + 4)),
        `brush at ${b.min} to ${b.max}`,
      ).toBe(true);
    }
    // Every brush is a ghost; only the four walls at the map's edges and the fills under a
    // neighbour's mesh (seraph/fill.ts) are no piece of the body.
    expect(brushes.every(b => b.ghost)).toBe(true);
    expect(brushes.filter(b => !b.tint)).toHaveLength(4 + LINE_FILLS.length + 2 * fills().length);
  });

  it('keeps brushes out of each other: touching is fine, overlapping is not', () => {
    for (const [i, a] of brushes.entries()) {
      for (const [j, b] of brushes.entries()) {
        const overlap = [0, 1, 2].every(
          k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9,
        );
        expect(i === j || !overlap, `brushes ${i} (${a.min}) and ${j} (${b.min})`).toBe(true);
      }
    }
  });

  it('leaves no crack a player could stand in and not get out of', () => {
    // Two brushes side by side on x or z, overlapping on the other horizontal axis and in height by
    // more than a step, with less than a body's width of nothing between them.
    for (const [i, a] of brushes.entries()) {
      for (const [j, b] of brushes.entries()) {
        if (i >= j) {
          continue;
        }
        const [y0, y1] = [Math.max(a.min[1], b.min[1]), Math.min(a.max[1], b.max[1])];
        for (const [x, y] of [
          [0, 2],
          [2, 0],
        ]) {
          const gap = Math.max(a.min[x] - b.max[x], b.min[x] - a.max[x]);
          const [lo, hi] = [Math.max(a.min[y], b.min[y]), Math.min(a.max[y], b.max[y])];
          // A third brush that fills the gap whole (a step of Hell's stair between two others) leaves no crack.
          const [g0, g1] = [Math.min(a.max[x], b.max[x]), Math.max(a.min[x], b.min[x])];
          const filled = brushes.some(
            c =>
              c.min[x] <= g0 &&
              c.max[x] >= g1 &&
              c.min[y] <= lo &&
              c.max[y] >= hi &&
              c.min[1] <= y0 &&
              c.max[1] >= y1,
          );
          expect(
            filled || gap < 1e-9 || gap > 2 * PLAYER_R + 0.1 || hi - lo < 1e-9 || y1 - y0 < 0.5,
            `brushes ${i} (${a.min}) and ${j} (${b.min}): a ${gap} m crack`,
          ).toBe(true);
        }
      }
    }
  });

  it('has no top under the keel but Hell, a kill floor under the river of lava only, and no water', () => {
    // Under the keel: Hell's crust, its stairs and its islets (hell.ts), none under the crust.
    const low = LAYOUT.filter(p => p.max[1] < LEVEL.keel);
    expect(low.every(p => ['crust', 'crag', 'islet'].includes(p.kind))).toBe(true);
    expect(Math.min(...solid.map(b => b.max[1]))).toBe(LEVEL.crust);
    // The kill floor is under the lava's surface; the crust covers each half but the river.
    expect(SERAPH.floor).toBeLessThan(LEVEL.lava);
    expect(LEVEL.lava).toBeLessThan(LEVEL.crust);
    for (const [x, z] of [
      [1, MID + RIVER + 1],
      [79, WING.edge - 1],
      [40, MID - RIVER - 1],
    ]) {
      expect(solid.some(b => b.max[1] === LEVEL.crust && within(b, x, z))).toBe(true);
    }
    for (const z of [MID - RIVER + 1, MID, MID + RIVER - 1]) {
      expect(solid.some(b => b.max[1] === LEVEL.crust && within(b, 20, z))).toBe(false);
    }
    // A body under WorldDef.water swims wherever it is (physics/modes.ts): the Chains route is
    // under the heart, so the basin is dry.
    expect(SERAPH.water).toBeUndefined();
  });

  it('has a unit sun above, gold; a pale gold zenith over a deep red horizon, and a light haze', () => {
    const { dir, color } = SERAPH.sun;
    expect(Math.hypot(...dir)).toBeCloseTo(1, 2);
    expect(dir[1]).toBeGreaterThan(0.8);
    expect(color[0]).toBeGreaterThan(color[2]);
    expect(Math.max(...color)).toBeGreaterThan(1);
    const [zenith, horizon] = SERAPH.sky;
    expect(zenith[0]).toBeGreaterThan(zenith[2]);
    expect(Math.min(...zenith)).toBeGreaterThan(Math.min(...horizon));
    expect(horizon[0]).toBeGreaterThan(4 * horizon[2]);
    expect(SERAPH.fog![3]).toBeGreaterThan(0);
    expect(SERAPH.fog![3]).toBeLessThanOrEqual(0.005);
  });
});

describe('SERAPHFALL, symmetry', () => {
  it('has a mirror twin for every brush across the line z = 100, out to the walls', () => {
    for (const [i, b] of brushes.entries()) {
      const t = twin(b);
      expect(
        brushes.some(c => same(c, t) && tinted(b, c)),
        `brush ${i} at ${b.min} to ${b.max}`,
      ).toBe(true);
    }
    expect(Math.min(...brushes.map(b => b.min[2]))).toBe(0);
    expect(Math.max(...brushes.map(b => b.max[2]))).toBe(ZED);
    // The body ends at the wing tip; only Hell's crust goes on under it to the wall, and the ruins'
    // back wall on the perch's rim (seraph/ruins.ts).
    expect(Math.max(...solid.filter(b => b.max[1] > LEVEL.crust).map(b => b.max[2]))).toBe(
      WALLS.back.z[1],
    );
    expect(
      Math.max(
        ...solid.filter(b => b.max[1] > LEVEL.crust && b.max[1] <= LEVEL.perch).map(b => b.max[2]),
      ),
    ).toBe(WING.tip);
  });

  it('mirrors the bases, the spawns, the packs and the fires, the blue spawns facing back', () => {
    const [r, b] = teams;
    expect(b.base).toEqual(flipped(r.base));
    expect(b.spawns).toEqual(r.spawns.map(([x, y, z]) => [x, y, ZED - z, Math.PI]));
    expect(r.spawns.every(s => s[3] === 0 && s[2] > r.base[2])).toBe(true);
    const key = (p: number[]) => p.slice(0, 3).join();
    for (const l of [
      SERAPH.packs,
      SERAPH.ammo,
      SERAPH.cells,
      SERAPH.vests,
      SERAPH.fires,
      SERAPH.plates!.slice(1),
    ]) {
      const keys = new Set(l!.map(key));
      expect(l!.every(p => keys.has(key(flipped(p))))).toBe(true);
    }
    expect(SERAPH.furies![0][2]).toBe(MID);
    expect(SERAPH.plates![0][2]).toBe(MID);
  });
});

describe('SERAPHFALL, camps and pickups', () => {
  it('has eight spawns a side on the perch, each with room for a body, apart, standing still', () => {
    for (const [team, { spawns }] of teams.entries()) {
      expect(spawns).toHaveLength(8);
      for (const [n, [x, y, z]] of spawns.entries()) {
        expect(y).toBe(LEVEL.perch);
        expect(
          brushes.some(
            b => b.max[1] === y && b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
          ),
          `team ${team}, spawn ${n}: a top`,
        ).toBe(true);
        expect(
          brushes.some(b => meets(b, x, y, z, PLAYER_H)),
          `team ${team}, spawn ${n}: room`,
        ).toBe(false);
        for (const [m, [u, , v]] of spawns.entries()) {
          expect(m === n || Math.hypot(u - x, v - z) >= 2, `spawns ${n} and ${m}`).toBe(true);
        }
        const p = spawn(0, world, n, team);
        move(p, { seq: 0, keys: 0, yaw: p.yaw, pitch: 0 }, world, team);
        expect(p).toEqual({ ...spawn(0, world, n, team), t: 1 });
      }
    }
  });

  it('stands each flag on its perch at the wing tip, its ring and pole clear, its team around it', () => {
    for (const [team, { base, spawns }] of teams.entries()) {
      const [x, y, z] = base;
      const r = FLAG_REACH;
      expect(base).toEqual(
        team
          ? flipped([WING.flag[0], LEVEL.perch, WING.flag[1]])
          : [WING.flag[0], LEVEL.perch, WING.flag[1]],
      );
      expect(
        brushes.some(
          b =>
            b.max[1] === y &&
            b.min[0] <= x - r &&
            b.max[0] >= x + r &&
            b.min[2] <= z - r &&
            b.max[2] >= z + r,
        ),
      ).toBe(true);
      expect(brushes.some(b => meets(b, x, y, z, FLAG_H))).toBe(false);
      for (const [sx, , sz] of spawns) {
        expect(Math.hypot(sx - x, sz - z)).toBeLessThan(25);
      }
    }
  });

  it('has packs that stand right, the power-ups on the Halo and the guard, the fires on the low route', () => {
    expect(problems(SERAPH)).toEqual([]);
    const all = ['packs', 'ammo', 'cells', 'vests', 'furies', 'plates'] as const;
    expect(all.flatMap(k => SERAPH[k]!).length).toBeLessThanOrEqual(PACK_BITS);
    expect(SERAPH.furies).toEqual([[expect.any(Number), LEVEL.halo, MID]]);
    // The guard's super armour, then one on each forge islet (the user, 2026-12-16).
    expect(SERAPH.plates).toEqual([
      [expect.any(Number), LEVEL.low, MID],
      on(ISLETS.forge),
      flipPoint(on(ISLETS.forge)),
    ]);
    for (const p of [...SERAPH.furies!, ...SERAPH.plates!]) {
      expect(
        solid.some(
          b =>
            b.max[1] === p[1] &&
            b.min[0] <= p[0] - 1 &&
            b.max[0] >= p[0] + 1 &&
            b.min[2] <= p[2] - 1 &&
            b.max[2] >= p[2] + 1,
        ),
      ).toBe(true);
      expect(brushes.some(b => meets(b, p[0], p[1], p[2], PLAYER_H))).toBe(false);
    }
    expect(SERAPH.fires!.length).toBeGreaterThanOrEqual(4);
    for (const [x, y, z, r] of SERAPH.fires!) {
      expect(y).toBeLessThan(LEVEL.low);
      // On a top, with a body's width of it left beside the flame.
      const top = solid.find(
        b => b.max[1] === y && b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
      )!;
      expect(top).toBeDefined();
      expect(top.max[0] - top.min[0] - (r + 0.5)).toBeGreaterThan(2 * PLAYER_R + 1);
    }
  });
});

describe('SERAPHFALL, the walked way', () => {
  it('joins the two camps by the Chains route for a body that only walks, drops and pulls itself up', () => {
    // The mesh alone: on a map of its own, the routes' links (jumps, kicks, the slide, the vault:
    // routes/seraph.ts) are priced out, and what is left is walked, dropped and pulled up.
    const alone = build(SERAPH);
    const nav = navOf(alone);
    for (const e of nav.out.flat()) {
      if (e.legs && (e.route! >= 0 || e.legs.some(l => l.k !== 'leap' || l.sprint))) {
        e.fails = 1e6;
      }
    }
    const [red, blue] = teams;
    const ways: [Spawn, Vec3][] = [
      [red.spawns[0], blue.base],
      [blue.spawns[0], red.base],
    ];
    for (const [from, to] of ways) {
      const steps = path(nav, alone, [from[0], from[1], from[2]], to);
      expect(steps.every(s => !s.leg || (s.leg.k === 'leap' && !s.leg.sprint))).toBe(true);
      const last = steps.at(-1)!.to;
      expect(Math.hypot(last[0] - to[0], last[2] - to[2])).toBeLessThan(0.5);
      expect(last[1]).toBeCloseTo(to[1], 1);
      // By the low route: under the body at the centre line, on the sword's guard.
      const low = steps.filter(s => Math.abs(s.to[2] - MID) < 20);
      expect(low.length).toBeGreaterThan(0);
      expect(low.every(s => s.to[1] <= LEVEL.low + 0.1)).toBe(true);
    }
  });
});
