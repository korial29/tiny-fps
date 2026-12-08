import { describe, expect, it } from 'vitest';
import { NORTH, SOUTH, Sim } from '../../test/pilot';
import { FLAG_H, FLAG_REACH, PLAYER_H, PLAYER_R, STEP_H } from './constants/core';
import { GRAB_MAX } from './constants/movement';
import { ROOFTOPS } from './map';
import { move, spawn } from './physics';
import { EV, KEY, TEX } from './types';
import type { PlayerState } from './types';
import { world, APEX, meets } from '../../test/map';

const { brushes, teams } = ROOFTOPS;

describe('ROOFTOPS', () => {
  it('is named for the title screen', () => {
    expect(ROOFTOPS.name).toBe('Rooftops');
  });

  it('has brushes with min below max on every axis, and textures that exist', () => {
    expect(brushes.length).toBeGreaterThan(20);
    const tex: number[] = Object.values(TEX);
    for (const [i, b] of brushes.entries()) {
      for (let a = 0; a < 3; a++) {
        expect(b.min[a], `brush ${i}, axis ${a}`).toBeLessThan(b.max[a]);
      }
      expect(tex).toContain(b.top);
      expect(tex).toContain(b.side);
      expect(b.tint?.every(c => c >= 0 && c <= 1) ?? true).toBe(true);
    }
  });

  it('keeps the geometry of the parkour course: the look changed materials and colours only', () => {
    // min x, y, z then max x, y, z of the 22 brushes as step 7 left them.
    const before = [
      [4, -30, 57.7, 24, 10, 76],
      [4, -30, 36, 24, 10, 53.5],
      [4, -30, 20, 24, 12.4, 36],
      [4, -30, -5, 24, 12.4, 7],
      [27, -30, 20, 47, 8, 50],
      [27, -30, 60, 47, 8, 76],
      [9, 12.2, 39, 19, 12.6, 47],
      [12, 10, 52, 14, 10.4, 53],
      [12, 10, 51, 14, 10.8, 52],
      [12, 10, 50, 14, 11.2, 51],
      [12, 10, 49, 14, 11.6, 50],
      [12, 10, 48, 14, 12, 49],
      [12, 10, 47, 14, 12.4, 48],
      [5, 10, 42, 5.5, 14, 42.5],
      [5, 10, 50, 5.5, 14, 50.5],
      [8, 12.4, 24, 20, 12.85, 24.45],
      [36, 8, 22, 37, 14.5, 48],
      [30, 8, 28, 34, 10, 32],
      [40, 8, 30, 44, 10.2, 34],
      [28, 9.2, 44, 35, 12, 46],
      [41.5, 7.6, 50, 42, 8, 60],
      [30, 8, 64, 34, 9.6, 68],
    ];
    expect(brushes.map(b => [...b.min, ...b.max])).toEqual(before);
    expect(teams.map(t => t.base)).toEqual([
      [14, 10, 62.5],
      [14, 12.4, 2.2],
    ]);
    expect(ROOFTOPS.floor).toBe(-25);
  });

  it('is white concrete with a few glass and steel volumes and colour accents, brick and wood rare', () => {
    const count = (id: number) => brushes.filter(b => b.top == id || b.side == id).length;
    expect(brushes.filter(b => b.top == TEX.CONCRETE).length).toBeGreaterThan(brushes.length / 3);
    expect(count(TEX.GLASS)).toBeGreaterThanOrEqual(2);
    expect(count(TEX.STEEL)).toBeGreaterThanOrEqual(4);
    expect(count(TEX.BRICK) + count(TEX.WOOD)).toBeLessThanOrEqual(2);
    const painted = brushes.filter(b => b.top == TEX.PAINT && b.tint);
    expect(painted.length).toBeGreaterThanOrEqual(3);
    // Accents are saturated: one channel well above another.
    for (const { tint } of painted) {
      expect(Math.max(...tint!) - Math.min(...tint!)).toBeGreaterThan(0.5);
    }
  });

  it('keeps brushes out of each other: touching is fine, overlapping is not', () => {
    for (const [i, a] of brushes.entries()) {
      for (const [j, b] of brushes.entries()) {
        const overlap = [0, 1, 2].every(
          k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9,
        );
        expect(i === j || !overlap, `brushes ${i} and ${j}`).toBe(true);
      }
    }
  });

  it('puts every spawn of both teams on a top, with room above it, outside every brush, clear of the others', () => {
    for (const [team, { spawns }] of teams.entries()) {
      expect(spawns.length).toBeGreaterThanOrEqual(8);
      for (const [n, [x, y, z]] of spawns.entries()) {
        const under = brushes.filter(
          b => b.min[0] < x && x < b.max[0] && b.min[2] < z && z < b.max[2],
        );
        expect(
          under.some(b => b.max[1] === y),
          `team ${team}, spawn ${n}: a top at ${y}`,
        ).toBe(true);
        // A whole body stands there: nothing within the cylinder's box from the feet up to the head.
        expect(
          brushes.some(b => meets(b, x, y, z, PLAYER_H)),
          `team ${team}, spawn ${n}: room`,
        ).toBe(false);
        for (const [m, [u, , v]] of spawns.entries()) {
          expect(m === n || Math.hypot(u - x, v - z) >= 2, `spawns ${n} and ${m}`).toBe(true);
        }
        // Standing, not falling, and well above the kill floor.
        const p = spawn(0, world, n, team);
        move(p, { seq: 0, keys: 0, yaw: p.yaw, pitch: 0 }, world, team);
        expect(p).toEqual({ ...spawn(0, world, n, team), t: 1 });
        expect(y).toBeGreaterThan(ROOFTOPS.floor + 20);
      }
    }
  });

  it('puts the teams on opposite roofs, facing the way to the other, and no spawn near the other base', () => {
    const [red, blue] = teams;
    expect(Math.hypot(red.base[0] - blue.base[0], red.base[2] - blue.base[2])).toBeGreaterThan(50);
    // Yaw 0 looks toward -z: red looks north, to the far end, blue looks back south.
    expect(red.spawns.every(s => s[3] === 0)).toBe(true);
    expect(blue.spawns.every(s => Math.cos(s[3]) < -0.99)).toBe(true);
    for (const [mine, other] of [
      [red, blue],
      [blue, red],
    ]) {
      for (const [x, , z] of mine.spawns) {
        expect(Math.hypot(x - mine.base[0], z - mine.base[2])).toBeLessThan(15);
        expect(Math.hypot(x - other.base[0], z - other.base[2])).toBeGreaterThan(50);
      }
    }
  });

  it('stands each flag on a top, with its ring and pole free of any other brush', () => {
    for (const [
      team,
      {
        base: [x, y, z],
      },
    ] of teams.entries()) {
      const r = FLAG_REACH;
      const top = brushes.find(
        b =>
          b.max[1] === y &&
          b.min[0] <= x - r &&
          b.max[0] >= x + r &&
          b.min[2] <= z - r &&
          b.max[2] >= z + r,
      );
      expect(top, `team ${team}: a roof under the whole ring`).toBeDefined();
      const blocks = brushes.some(
        b =>
          b.min[0] < x + r &&
          b.max[0] > x - r &&
          b.min[2] < z + r &&
          b.max[2] > z - r &&
          b.min[1] < y + FLAG_H &&
          b.max[1] > y + 1e-6,
      );
      expect(blocks, `team ${team}: room`).toBe(false);
    }
  });

  it('has a kill floor well below every roof, a unit sun above the horizon and a sky', () => {
    const lowest = Math.min(...brushes.map(b => b.max[1]));
    expect(ROOFTOPS.floor).toBeLessThan(lowest - 20);
    const { dir, color } = ROOFTOPS.sun;
    expect(Math.hypot(...dir)).toBeCloseTo(1, 6);
    expect(dir[1]).toBeGreaterThan(0.3);
    expect(dir[1]).toBeLessThan(0.9);
    expect(Math.max(...color)).toBeGreaterThan(1);
    const [zenith, horizon] = ROOFTOPS.sky;
    // Blue overhead, paler at the horizon.
    expect(zenith[2]).toBeGreaterThan(zenith[0]);
    expect(Math.min(...horizon)).toBeGreaterThan(Math.min(...zenith));
    // A light haze.
    expect(ROOFTOPS.fog![3]).toBeGreaterThan(0);
    expect(ROOFTOPS.fog![3]).toBeLessThanOrEqual(0.02);
  });

  describe('walked with the real physics', () => {
    /**
     * Steers the player toward (x, z) with the forward key, jumping on every step when `jump`,
     * until within a step of it or `max` steps; then lets it settle to the ground.
     */
    const go = (p: PlayerState, [x, z]: [number, number], jump = false, max = 600) => {
      for (let k = 0; k < max; k++) {
        const [dx, dz] = [x - p.x, z - p.z];
        if (Math.hypot(dx, dz) < 0.1) {
          break;
        }
        const keys = KEY.FORWARD | (jump ? KEY.JUMP : 0);
        move(p, { seq: k, keys, yaw: Math.atan2(-dx, -dz), pitch: 0 }, world);
      }
      for (let k = 0; k < 120 && !p.ground; k++) {
        move(p, { seq: k, keys: 0, yaw: p.yaw, pitch: 0 }, world);
      }
    };
    /** A run of legs: walk to each point, the ones marked `true` hopping all the way. */
    const route = (p: PlayerState, legs: ([number, number] | [number, number, true])[]) =>
      legs.forEach(([x, z, jump]) => go(p, [x, z], jump));
    const on = (p: PlayerState, y: number, [x0, z0, x1, z1]: number[]) =>
      p.ground && p.y === Math.fround(y) && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;

    it('crosses the 2.5 m gap from the start roof to the next one with a jump', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
      ]);
      expect(on(p, 10, [4, 36, 24, 53.5])).toBe(true);
    });

    /**
     * Holds the keys until the player is put back at a spawn (feet jump up by over 5 m), at most
     * `max` steps. Returns the lowest feet height seen, and whether it respawned.
     */
    const fall = (p: PlayerState, keys: number, yaw: number, max = 800) => {
      let low = Infinity;
      for (let k = 0; k < max; k++) {
        const y = p.y;
        move(p, { seq: k, keys, yaw, pitch: 0 }, world);
        low = Math.min(low, p.y);
        if (p.y > y + 5) {
          return { low, respawned: true };
        }
      }
      return { low, respawned: false };
    };

    it('does not cross it with a walk: it falls and respawns at the spawn of its id', () => {
      const p = spawn(0, world, 2);
      go(p, [16, 60]);
      const r = fall(p, KEY.FORWARD, 0);
      expect(r.respawned).toBe(true);
      expect(r.low).toBeLessThan(ROOFTOPS.floor + 1);
      // The step that respawned reports it.
      expect(p).toMatchObject({ ...spawn(0, world, 0), yaw: 0, ev: EV.RESPAWN });
    });

    it('climbs the stair onto the platform, passing 0.4 m steps, and walks under it', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [13, 53.2],
      ]);
      let top = 0;
      for (let k = 0; k < 240 && p.z > 39.6; k++) {
        const [dx, dz] = [13 - p.x, 39.6 - p.z];
        move(p, { seq: k, keys: KEY.FORWARD, yaw: Math.atan2(-dx, -dz), pitch: 0 }, world);
        top = Math.max(top, p.y);
      }
      expect(on(p, 12.6, [9, 39, 19, 47])).toBe(true);
      expect(top).toBe(Math.fround(12.6));

      // Under it: the same roof, 2.2 m clear, and a jump bumps the head.
      const q = spawn(0, world, 2);
      route(q, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [16, 43],
      ]);
      expect(on(q, 10, [9, 39, 19, 47])).toBe(true);
      let high = 0;
      move(q, { seq: 0, keys: KEY.JUMP, yaw: 0, pitch: 0 }, world);
      for (let k = 0; k < 60; k++) {
        move(q, { seq: k, keys: 0, yaw: 0, pitch: 0 }, world);
        high = Math.max(high, q.y);
      }
      expect(high).toBeCloseTo(12.2 - PLAYER_H, 3);
    });

    it('crosses the 3 m gap from the platform to the high roof, then drops to the east roof', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [13, 53.2],
        [13, 39.6],
        [13, 32, true],
      ]);
      expect(on(p, 12.4, [4, 20, 24, 36])).toBe(true);
      // Over the pipe lying along it (a 0.45 m step), to the east edge, and a jump down 4.4 m.
      route(p, [
        [16, 25],
        [23.4, 25],
        [31, 25, true],
      ]);
      expect(on(p, 8, [27, 20, 47, 50])).toBe(true);
    });

    it('goes round the wall and the lintel, and over the beam to the far roof', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [13, 53.2],
        [13, 39.6],
        [13, 32, true],
        [16, 25],
        [23.4, 25],
        [31, 25, true],
        // The 1 m way round the lintel, then east past the end of the wall, then the beam.
        [27.3, 26],
        [27.3, 49],
        [41.75, 49.2],
        [41.75, 62],
      ]);
      expect(on(p, 8, [27, 60, 47, 76])).toBe(true);
    });

    it('cannot cross the 8 m gap to the north roof: it falls and respawns', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [13, 53.2],
        [13, 39.6],
        [13, 32, true],
        [14, 21],
      ]);
      expect(p.y).toBe(Math.fround(12.4));
      // Hopping north from the edge: the first jump lands in the gap, and the far side is a wall.
      const r = fall(p, KEY.FORWARD | KEY.JUMP, 0);
      expect(r.respawned).toBe(true);
      expect(r.low).toBeLessThan(ROOFTOPS.floor + 1);
      expect(p).toMatchObject({ y: 10, ground: true });
    });

    it('stops at the lintel standing: a 1.2 m low gap is too low to walk under', () => {
      const p = spawn(0, world, 2);
      route(p, [
        [16, 72],
        [16, 57.5],
        [16, 50, true],
        [13, 53.2],
        [13, 39.6],
        [13, 32, true],
        [16, 25],
        [23.4, 25],
        [31, 25, true],
        [29, 26],
        [29, 45],
      ]);
      expect(p.z).toBeCloseTo(44 - PLAYER_R, 2);
      expect(p.y).toBe(8);
      expect(9.2 - 8).toBeLessThan(PLAYER_H);
    });

    it('keeps its ledges 1.5 to 2.5 m high: out of a jump, within the hands, and climbed', () => {
      // Each: where to run from, which way (yaw), the floor under the player, the top, and the
      // coordinate along the run at which to jump (1.2 m from the face).
      const ledges: [
        from: [number, number],
        yaw: number,
        floor: number,
        top: number,
        at: number,
      ][] = [
        [[32, 22], SOUTH, 8, 10, 26.8],
        [[42, 24], SOUTH, 8, 10.2, 28.8],
        [[16, 44.5], NORTH, 10, 12.4, 37.2],
      ];
      for (const [[x, z], yaw, floor, top, at] of ledges) {
        expect(top - floor).toBeGreaterThanOrEqual(1.5);
        expect(top - floor).toBeLessThanOrEqual(GRAB_MAX + 1e-9);
        // More than a jump and a step reach, as far as a hand and no further.
        expect(top - floor).toBeGreaterThan(APEX + STEP_H);
        const s = new Sim(spawn(0, world, 0), world).put(x, floor, z, yaw);
        s.until(p => (yaw === NORTH ? p.z <= at : p.z >= at), KEY.FORWARD, yaw);
        s.step(KEY.FORWARD | KEY.JUMP, yaw);
        s.until(p => p.ground && p.y > floor + 1, KEY.FORWARD, yaw, 200);
        expect(s.p.y, `ledge ${top}`).toBe(Math.fround(top));
        expect(s.ev & (EV.GRAB | EV.CLIMB), `ledge ${top}`).toBe(EV.GRAB | EV.CLIMB);
      }
    });

    it('has a long wall, a stretch of floor beside it, and a pipe and poles as narrow boxes', () => {
      const wall = brushes.find(
        b => b.max[1] - b.min[1] > 6 && b.max[0] - b.min[0] <= 2 && b.max[2] - b.min[2] > 20,
      )!;
      expect(wall).toBeDefined();
      // Over 4 m clear above the roof it stands on, and 9 m of floor to run on beside it.
      expect(wall.max[1] - 8).toBeGreaterThan(4);
      const beside = brushes.find(b => b.max[1] === 8 && b.min[0] <= wall.min[0] - 9)!;
      expect(beside).toBeDefined();
      const narrow = brushes.filter(b => b.max[0] - b.min[0] < 1 || b.max[2] - b.min[2] < 1);
      expect(narrow.length).toBeGreaterThanOrEqual(4);
    });
  });
});
