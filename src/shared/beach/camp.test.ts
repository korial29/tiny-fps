import { describe, expect, it } from 'vitest';
import { problems, takes } from '../../../test/pickups';
import { BEACH, CAMP, FRAME, HOLD, HULL, LAYOUT, PROPS, HEARTH, ZED } from '../beach';
import { FLAK_MAX } from '../flak/constants';
import { RACK_R } from '../constants/guns';
import { FLAG_H, FLAG_REACH, PLAYER_H, STEP_H } from '../constants/core';
import { TEAM_TINT } from '../map';
import { move, spawn } from '../physics';
import { ground } from '../relief';
import { world, brushes, MID, same, meets, pieces, teams } from '../../../test/beach';

describe('LANDFALL, camps, racks and packs', () => {
  it('has eight spawns a side on the level sand of the camp, with room for a body, apart, standing still', () => {
    for (const [team, { spawns }] of teams.entries()) {
      expect(spawns).toHaveLength(8);
      for (const [n, [x, y, z]] of spawns.entries()) {
        expect(y).toBe(CAMP);
        for (const [u, v] of [
          [0, 0],
          [1.5, 0],
          [-1.5, 0],
          [0, 1.5],
          [0, -1.5],
        ]) {
          expect(ground(world, x + u, z + v), `team ${team}, spawn ${n}`).toBe(y);
        }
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

  it("lays each camp's hearth, logs, firewood, mats and one fish rack round it, drawn only: nothing to collide with", () => {
    for (const red of [true, false]) {
      const [x, z] = [HEARTH[0], red ? HEARTH[1] : ZED - HEARTH[1]];
      const mine = LAYOUT.pieces.filter(p => PROPS.includes(p.kind) && p.min[2] > MID === red);
      expect(mine.map(p => p.kind).sort()).toEqual([
        'drying',
        'hearth',
        'log',
        'log',
        'log',
        'mat',
        'mat',
        'mat',
        'wood',
      ]);
      for (const p of mine) {
        // Within 8 m of the hearth, on the camp's level sand, and no brush where it lies.
        expect(
          Math.hypot((p.min[0] + p.max[0]) / 2 - x, (p.min[2] + p.max[2]) / 2 - z),
        ).toBeLessThan(8);
        expect(p.min[1]).toBe(CAMP);
        expect(brushes.some(b => same(b, { ...b, min: p.min, max: p.max }))).toBe(false);
      }
    }
    // The escape pod that stood there is gone: nothing solid over the camp's sand round the hearth.
    expect(
      brushes.filter(
        b =>
          b.max[1] > CAMP + 0.2 &&
          [HEARTH[1], ZED - HEARTH[1]].some(
            z =>
              b.max[0] > HEARTH[0] - 3 &&
              b.min[0] < HEARTH[0] + 3 &&
              b.max[2] > z - 3 &&
              b.min[2] < z + 3,
          ),
      ),
    ).toEqual([]);
  });

  it("stands each flag on a step in its team's colour by the hearth, the ring and the pole clear", () => {
    for (const [team, { base, spawns }] of teams.entries()) {
      const [x, y, z] = base;
      const dais = brushes.filter(
        b => b.max[1] === y && b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
      );
      expect(dais).toHaveLength(1);
      expect(dais[0].tint).toBe(TEAM_TINT[team]);
      // A step up from the camp's sand, walked onto.
      expect(y - CAMP).toBeLessThanOrEqual(STEP_H);
      expect(ground(world, x, z)).toBe(CAMP);
      for (const b of brushes) {
        expect(meets(b, x, y, z, FLAG_H)).toBe(false);
        const [dx, dz] = [
          Math.max(b.min[0] - x, 0, x - b.max[0]),
          Math.max(b.min[2] - z, 0, z - b.max[2]),
        ];
        expect(Math.hypot(dx, dz) >= FLAG_REACH || b.max[1] <= y || b.min[1] >= y + PLAYER_H).toBe(
          true,
        );
      }
      const side = team ? ZED - HEARTH[1] : HEARTH[1];
      expect(Math.hypot(x - HEARTH[0], z - side)).toBeLessThan(HEARTH[2] + 5);
      for (const [u, , v] of spawns) {
        expect(Math.hypot(u - x, v - z)).toBeLessThan(25);
        expect(Math.hypot(u - x, v - z)).toBeGreaterThan(8);
      }
    }
  });

  it('stands each rack and pack on a top clear of brushes, off the flag bases', () => {
    expect(problems(BEACH)).toEqual([]);
  });

  it("has Highline's share of packs: twelve of health, twenty of ammo, eleven cells and three armours, a few on every way", () => {
    expect(BEACH.packs).toHaveLength(12);
    expect(BEACH.ammo).toHaveLength(20);
    expect(BEACH.cells).toHaveLength(11);
    expect(BEACH.vests).toHaveLength(3);
    const onLine = (l: number[][]) => l.filter(p => p[2] === MID).length;
    expect([BEACH.packs!, BEACH.ammo!, BEACH.cells!, BEACH.vests!].map(onLine)).toEqual([
      2, 2, 1, 1,
    ]);
    const all = [...BEACH.packs!, ...BEACH.ammo!, ...BEACH.cells!, ...BEACH.vests!];
    // In the lagoon, on the strand, by the trees, in the hold and on the hull.
    expect(all.filter(p => p[0] < FRAME.shore).length).toBeGreaterThanOrEqual(8);
    expect(all.filter(p => p[0] > 76).length).toBeGreaterThanOrEqual(8);
    expect(all.filter(p => p[1] === HOLD.floor)).toHaveLength(3);
    expect(all.filter(p => p[1] > HULL.axis[1]).length).toBe(3);
  });

  it('puts the basic weapons in the camp, on the sand under a tarpaulin, the rifle by the trees and the rail by the water', () => {
    const [{ rack, blade, rifle, rail, spawns }] = teams;
    for (const r of [rack!, blade!]) {
      expect(r[1] - CAMP).toBeLessThanOrEqual(STEP_H);
      expect(Math.min(...spawns.map(([x, , z]) => Math.hypot(x - r[0], z - r[2])))).toBeLessThan(8);
      expect(
        pieces('shelter').some(
          p => p.min[0] < r[0] && p.max[0] > r[0] && p.min[1] > r[1] + PLAYER_H,
        ),
      ).toBe(true);
    }
    expect(rifle![0]).toBeGreaterThan(80);
    expect(rail![0]).toBeLessThan(39);
    expect(Math.abs(rifle![2] - rail![2])).toBeGreaterThan(15);
    for (const r of [rifle!, rail!]) {
      expect(r[2] - MID).toBeGreaterThan(25);
      expect(HEARTH[1] - r[2]).toBeGreaterThan(20);
    }
  });

  it('has a flak rack a side on the open strand, mirrored, where a marine dropped on it stands and takes it', () => {
    const [red, blue] = teams;
    const [x, y, z] = red.flak!;
    expect(blue.flak).toEqual([x, y, ZED - z]);
    expect(y).toBe(ground(world, x, z));
    expect(takes(BEACH, red.flak!)).toBe(FLAK_MAX);
    expect(takes(BEACH, blue.flak!)).toBe(FLAK_MAX);
    // Clear of the flag base and of every other rack's circle (problems() checks the latter too).
    expect(Math.hypot(x - red.base[0], z - red.base[2])).toBeGreaterThan(FLAG_REACH + RACK_R);
    for (const other of [red.rack, red.blade, red.rifle, red.rail, red.rocket]) {
      expect(Math.hypot(x - other![0], z - other![2])).toBeGreaterThan(2 * RACK_R);
    }
  });
});
