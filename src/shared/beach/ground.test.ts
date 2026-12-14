import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WEST } from '../../../test/pilot';
import { checksum, nodes } from '../../../test/relief';
import {
  BEACH,
  BUNKER,
  FOOT,
  CAMP,
  CELL,
  DEPTH,
  EDGE,
  FLATS,
  FRAME,
  FURROW,
  HULL,
  ZED,
  at,
  walked,
} from '../beach';
import { EYE, SWIM_DEPTH, SWIM_SPEED } from '../constants/core';
import { ground } from '../relief';
import { EV, KEY, MODE } from '../types';
import { world, relief, MID, red, teams } from '../../../test/beach';

describe('LANDFALL, the sand and the seabed', () => {
  it("is a 4 m lattice round the beach, its hole the bunker's, bound by an ellipse the play area is inside", () => {
    expect(relief.cell).toBe(CELL);
    // The bunker's footprint: 44 m along x, 12 m either side of the centre line.
    expect(relief.hole).toEqual(FOOT);
    expect(FOOT).toEqual([BUNKER.X0, MID - BUNKER.Z, BUNKER.X1, MID + BUNKER.Z]);
    // On the lattice's lines, or the squares it cuts are drawn over the hatch.
    expect(FOOT.map((v, k) => (v - (k & 1 ? MID : 0)) % CELL)).toEqual([0, -0, 0, 0]);
    expect(relief.pits).toHaveLength(0);
    const [cx, cz, a, b] = relief.bound;
    for (const x of [-15, EDGE.east]) {
      for (const z of [0, ZED]) {
        expect(Math.hypot((x - cx) / a, (z - cz) / b)).toBeLessThan(1);
      }
    }
    // No ground is missing anywhere a runner can be, nor under the wreck.
    for (let x = -15; x <= EDGE.east; x += 2.5) {
      for (let z = 0; z <= ZED; z += 2.5) {
        expect(ground(world, x, z)).toBeGreaterThan(-10);
      }
    }
    // walked() is what the physics reads.
    for (let k = 0; k < 400; k++) {
      const [x, z] = [-20 + ((k * 37) % 127) + 0.31, ((k * 53) % 249) + 0.77];
      expect(walked(x, z)).toBeCloseTo(ground(world, x, z), 9);
    }
  });

  it('meets the water at x 30, rises to 2.5 m at the trees and falls to 3 m under it at x 0, and on', () => {
    // Clear of the furrow and of the camp.
    for (const z of [153, 169, 97, 81]) {
      expect(at(FRAME.shore, z)).toBe(FRAME.water);
      expect(at(FRAME.sea, z)).toBeCloseTo(-3, 6);
      expect(at(-20, z)).toBeCloseTo(-5, 6);
      expect(Math.abs(at(FRAME.trees, z) - 2.5)).toBeLessThan(0.5);
      for (let x = -28; x < FRAME.shore; x += CELL) {
        expect(at(x, z)).toBeLessThan(at(x + CELL, z));
      }
      // Wet sand first, level across the beach; the dunes come from mid beach up.
      for (let x = FRAME.shore; x <= 44; x += CELL) {
        expect(at(x, z)).toBeCloseTo((2.5 * (x - FRAME.shore)) / 60, 9);
      }
    }
    const dunes = nodes(relief)
      .filter(([x, z]) => x > 60 && x < FRAME.trees && Math.abs(Math.abs(z - MID) - 36) < 8)
      .map(([x, , h]) => h - (2.5 * (x - FRAME.shore)) / 60);
    expect(Math.max(...dunes)).toBeGreaterThan(0.25);
    expect(Math.max(...dunes)).toBeLessThan(0.6);
    expect(Math.min(...dunes)).toBeLessThan(-0.15);
    expect(Math.min(...dunes)).toBeGreaterThan(-0.5);
  });

  it('is the same on both sides of the centre line, node for node', () => {
    for (const [x, z, h] of nodes(relief)) {
      expect(h).toBe(Math.fround(at(x, ZED - z)));
      expect(h).toBe(Math.fround(at(x, z)));
    }
  });

  it('builds the same lattice on every engine: no Math.sin, cos, pow or ** in it, its bits pinned', () => {
    const src = readFileSync(new URL('../beach.ts', import.meta.url), 'utf8').replace(
      /\/\*[^]*?\*\/|\/\/.*/g,
      '',
    );
    expect(
      src.match(/\*\*|Math\.(?!imul|sqrt|abs|min|max|floor|ceil|round|fround|PI)\w+/g) ?? [],
    ).toEqual([]);
    expect(at(61.5, 143.25)).toBe(at(61.5, 143.25));
    expect(checksum(relief)).toBe(524550638);
  });

  it('is never steeper than 30 degrees, node to node', () => {
    const { nx, nz, h } = relief;
    let steep = 0;
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const n = i + j * nx;
        steep = Math.max(steep, Math.abs(h[n + 1] - h[n]), Math.abs(h[n + nx] - h[n]));
      }
    }
    expect(steep / CELL).toBeLessThan(0.577);
    expect(steep / CELL).toBeGreaterThan(0.3);
  });

  it('has the furrow the nose ploughed on the centre line, from the waterline to the nose, a bank of sand on each side', () => {
    for (const x of [48, 76, 80, 88, 96]) {
      const beach = at(x, MID + 28);
      expect(at(x, MID), `x ${x}`).toBeLessThan(beach - 0.3);
      expect(at(x, MID + 12), `x ${x}`).toBeGreaterThan(beach + 0.3);
      expect(at(x, MID + 12)).toBeGreaterThan(at(x, MID + 20));
      expect(at(x, MID + 8)).toBeGreaterThan(at(x, MID + 4));
    }
    // In the open gaps it is all there: FURROW deep, the banks FURROW high.
    const [deep, high] = FURROW;
    expect(at(76, MID) - (2.5 * 46) / 60).toBeCloseTo(-deep, 1);
    expect(at(76, MID + 12) - at(76, MID + 28)).toBeGreaterThan(high - 0.5);
    // The first gap's is under water, to wade through: never out of depth.
    expect(at(40, MID)).toBeLessThan(-0.5);
    expect(at(40, MID)).toBeGreaterThan(DEPTH + 0.4);
    // None in the lagoon; the sand the nose pushed up is before it, behind the trees.
    expect(at(24, MID)).toBeCloseTo(-0.6, 9);
    expect(at(108, MID)).toBeGreaterThan(at(108, MID + 28) + 1);
  });

  it("is exactly level where the game needs it: the camp, the tip of the wing, the way in to the hold, the bunker's roof", () => {
    // The bunker's hole has no ground: its brushes are the floor there.
    const hole = (x: number, z: number) =>
      x >= FOOT[0] && x <= FOOT[2] && z >= FOOT[1] && z <= FOOT[3];
    for (const [x0, z0, x1, z1, y] of FLATS) {
      for (let x = x0 - 1.5; x <= x1 + 1.5; x += 0.5) {
        for (let z = z0 - 1.5; z <= z1 + 1.5; z += 0.5) {
          if (hole(x, z)) {
            continue;
          }
          expect(ground(world, x, z), `${x}, ${z}`).toBe(Math.fround(y));
          expect(ground(world, x, ZED - z), `${x}, ${ZED - z}`).toBe(Math.fround(y));
        }
      }
    }
    expect(FLATS.at(-1)![4]).toBe(CAMP);
  });
});

describe('LANDFALL, the water', () => {
  it('has no rule of its own: the kill floor is 1.4 m under the surface, a standing eye still over it', () => {
    expect(BEACH.floor).toBe(DEPTH);
    expect(DEPTH + EYE).toBeGreaterThan(FRAME.water + 0.15);
    expect(DEPTH).toBeLessThan(FRAME.water - 1);
  });

  it('is waded 14 m out from the waterline all along the beach, and too deep from there west', () => {
    for (let z = EDGE.cape + 2; z <= ZED - EDGE.cape - 2; z += 2) {
      // The tail lies in it.
      if (Math.abs(z - MID) < HULL.r + 2) {
        continue;
      }
      for (let x = -15; x <= FRAME.shore; x += 0.5) {
        const y = ground(world, x, z);
        expect(y < DEPTH, `${x}, ${z}`).toBe(x < 16);
        expect(x > 16.5 ? y : 0).toBeGreaterThan(DEPTH);
      }
    }
  });

  it('lets a runner who walks out to sea swim from where the bed passes SWIM_DEPTH: afloat, slow, never respawned', () => {
    for (const z of [147, 157, 175, 195, 205, 95, 65]) {
      const s = red().put(FRAME.shore, 0, z, WEST);
      let respawned = false;
      // Up to his first stroke: further out the islets stand in the way, and he climbs them.
      s.until(
        p => ((respawned ||= (p.ev & EV.RESPAWN) !== 0), p.mode === MODE.SWIM),
        () => KEY.FORWARD,
        WEST,
        600,
      );
      s.run(100, KEY.FORWARD, WEST);
      expect(respawned, `z ${z}`).toBe(false);
      expect(s.p.mode, `z ${z}`).toBe(MODE.SWIM);
      expect(s.p.x).toBeLessThan(FRAME.shore - 10);
      expect(s.p.y).toBeCloseTo(FRAME.water - SWIM_DEPTH, 5);
      expect(Math.hypot(s.p.vx, s.p.vz)).toBeLessThan(SWIM_SPEED + 1e-3);
      expect(s.modes.has(MODE.SWIM)).toBe(true);
    }
  });

  it('keeps everything a runner is given above the water: the spawns, the bases, the racks and the packs', () => {
    const all = [
      ...teams.flatMap(t => [t.base, t.rack!, t.blade!, t.rifle!, t.rail!, ...t.spawns]),
      ...BEACH.packs!,
      ...BEACH.ammo!,
      ...BEACH.cells!,
      ...BEACH.vests!,
    ];
    for (const p of all) {
      expect(p[1]).toBeGreaterThan(FRAME.water + 0.3);
    }
  });
});
