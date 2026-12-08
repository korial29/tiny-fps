import { describe, expect, it } from 'vitest';
import * as lines from '../../test/lines';
import { problems, takes } from '../../test/pickups';
import { EAST, NORTH, SOUTH, Sim } from '../../test/pilot';
import { FLAK_MAX } from './flak/constants';
import {
  FLAG_H,
  FLAG_REACH,
  GRAVITY,
  JUMP_SPEED,
  PLAYER_H,
  PLAYER_R,
  RUN_SPEED,
  STEP_H,
} from './constants/core';
import { GRAB_MAX } from './constants/movement';
import { RACK_R } from './constants/guns';
import { ROOFTOPS } from './map';
import { move, spawn } from './physics';
import { EV, KEY, MODE, TEX } from './types';
import type { PlayerState } from './types';
import { touches } from './ctf';
import { build } from './world';

const world = build(ROOFTOPS);
const { brushes, teams } = ROOFTOPS;
/** The highest a jump lifts the feet. */
const APEX = JUMP_SPEED ** 2 / (2 * GRAVITY);

/** Whether the brush meets the open box of the standing cylinder at (x, z) from y to y + h. */
const meets = (b: (typeof brushes)[number], x: number, y: number, z: number, h: number) =>
  b.min[0] < x + PLAYER_R &&
  b.max[0] > x - PLAYER_R &&
  b.min[2] < z + PLAYER_R &&
  b.max[2] > z - PLAYER_R &&
  b.min[1] < y + h &&
  b.max[1] > y + 1e-6;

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

describe('ROOFTOPS, racks and packs', () => {
  it('stands each rack and pack on a top clear of brushes, off the flag bases', () => {
    expect(problems(ROOFTOPS)).toEqual([]);
  });

  it('has a rack on each spawn roof and a few health packs on the roofs between', () => {
    expect(teams.map(t => t.rack)).toEqual([
      [11, 10, 69],
      [17, 12.4, -1.2],
    ]);
    expect(ROOFTOPS.packs).toHaveLength(3);
    expect(ROOFTOPS.ammo).toHaveLength(3);
    expect(ROOFTOPS.cells).toHaveLength(3);
  });

  it('has a katana rack 2.5 m from each gun rack, on its roof, outside its circle and the spawns’', () => {
    expect(teams.map(t => t.blade)).toEqual([
      [13.5, 10, 69],
      [14.5, 12.4, -1.2],
    ]);
    for (const { rack, blade, spawns } of teams) {
      expect(Math.hypot(blade![0] - rack![0], blade![2] - rack![2])).toBeCloseTo(2.5, 6);
      expect(blade![1]).toBe(rack![1]);
      for (const [x, y, z] of spawns) {
        expect(y === blade![1] && Math.hypot(x - blade![0], z - blade![2]) < RACK_R).toBe(false);
      }
    }
  });

  it('has a flak rack 2.5 m further along the row of racks, clear of the spawns, where a marine stands and takes it', () => {
    expect(teams.map(t => t.flak)).toEqual([
      [21, 10, 69],
      [7, 12.4, -1.2],
    ]);
    for (const { rifle, flak, spawns } of teams) {
      expect(Math.hypot(flak![0] - rifle![0], flak![2] - rifle![2])).toBeCloseTo(2.5, 6);
      for (const [x, y, z] of spawns) {
        expect(y === flak![1] && Math.hypot(x - flak![0], z - flak![2]) < RACK_R).toBe(false);
      }
      expect(takes(ROOFTOPS, flak!)).toBe(FLAK_MAX);
    }
  });
});

describe('ROOFTOPS, the lines the course is laid out for', () => {
  /** A sim of the course, the player at (x, y, z) facing yaw. */
  const at = (x: number, y: number, z: number, yaw = NORTH) =>
    new Sim(spawn(0, world, 0), world).put(x, y, z, yaw);
  /** Standing on a roof: its height, and the box it is over. */
  const onRoof = (p: PlayerState, y: number, [x0, z0, x1, z1]: number[]) =>
    p.ground && p.y === Math.fround(y) && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  const [A, B, C, E, F, G] = [
    [4, 57.7, 24, 76],
    [4, 36, 24, 53.5],
    [4, 20, 24, 36],
    [27, 20, 47, 50],
    [4, -5, 24, 7],
    [27, 60, 47, 76],
  ];

  it('crosses the 4.2 m gap from the start roof to the next with a run and a jump', () => {
    const s = Sim.at(world, 2);
    expect(onRoof(s.p, 10, A)).toBe(true);
    lines.gapAB(s);
    expect(onRoof(s.p, 10, B)).toBe(true);
  });

  it('does not cross it by walking off the edge: the hands have nothing to catch, it falls', () => {
    const s = Sim.at(world, 2);
    s.goTo(16, 57.5);
    // Straight on into the gap: it falls away from both roofs, never up onto the far one.
    const fell = s.until(p => p.y < -10, KEY.FORWARD, NORTH, 400);
    expect(fell).toBeGreaterThan(0);
    expect(s.ev & EV.GRAB).toBe(0);
    expect(s.p.z).toBeGreaterThan(53.5);
  });

  it('climbs from the low roof to the high one by the 2.4 m ledge: a jump, a catch, a climb', () => {
    const s = at(22, 10, 45);
    lines.ledgeBC(s);
    expect(onRoof(s.p, 12.4, C)).toBe(true);
    expect(s.ev & (EV.GRAB | EV.CLIMB)).toBe(EV.GRAB | EV.CLIMB);
  });

  it('crosses the 13 m chasm to the far roof only by sprint, jump and dash, or by a double jump', () => {
    const tries = (to: 'F' | 'C', how: Parameters<typeof lines.chasm>[2]) => {
      const s = to === 'F' ? at(22, 12.4, 35) : at(22, 12.4, -3, SOUTH);
      lines.chasm(s, to, how);
      return { ok: onRoof(s.p, 12.4, to === 'F' ? F : C), fell: s.low < ROOFTOPS.floor + 1 };
    };
    for (const to of ['F', 'C'] as const) {
      // The moves: a sprint, a jump, and a dash or a double jump partway.
      expect(tries(to, { sprint: true, dash: 40 }).ok, `${to}, sprint and dash`).toBe(true);
      expect(tries(to, { sprint: true, double: 40 }).ok, `${to}, sprint and double jump`).toBe(
        true,
      );
      // Each alone, or without the sprint, is short of it: a fall to the kill floor.
      const short = [
        tries(to, { sprint: true }),
        tries(to, { sprint: false }),
        ...[30, 40, 50].map(d => tries(to, { sprint: false, dash: d })),
        ...[30, 40, 50].map(d => tries(to, { sprint: false, double: d })),
      ];
      expect(short.map(r => [r.ok, r.fell])).toEqual(short.map(() => [false, true]));
    }
  });

  it('drops from the high roof to the east one by a jump across the 3 m alley', () => {
    const s = at(16, 12.4, 24.5, EAST);
    lines.alleyCE(s);
    expect(onRoof(s.p, 8, E)).toBe(true);
  });

  it('climbs the 2.0 m ledge on the east roof', () => {
    const s = at(30, 8, 24.5, SOUTH);
    lines.ledgeE(s);
    expect(s.p.y).toBe(10);
    expect(s.p.z).toBeGreaterThan(28);
    expect(s.ev & EV.CLIMB).toBe(EV.CLIMB);
  });

  it('runs along the long wall and kicks off it back to the roof', () => {
    const s = at(35.55, 8, 40);
    lines.wallrunE(s);
    expect(s.ev & (EV.WALLRUN_START | EV.WALLRUN_END)).toBe(EV.WALLRUN_START | EV.WALLRUN_END);
    expect(s.modes.has(MODE.WALLRUN)).toBe(true);
    // Eight metres or so along the wall, then off it, west.
    expect(s.p.z).toBeLessThan(36);
    expect(s.p.x).toBeLessThan(36 - PLAYER_R);
    expect(s.low).toBeGreaterThan(7.9);
  });

  it('runs along the long wall from a jump at a normal run, 0.3 m from it, with no sprint', () => {
    // The lane west of the wall (its face is at x = 36), a run to RUN_SPEED, then a jump.
    const s = at(35.3, 8, 46);
    s.until(p => -p.vz >= RUN_SPEED - 0.01, KEY.FORWARD, NORTH, 60);
    expect(s.p.mode).toBe(MODE.GROUND);
    s.step(KEY.FORWARD | KEY.JUMP, NORTH);
    s.until(p => p.mode === MODE.WALLRUN, KEY.FORWARD, NORTH, 20);
    expect(s.p.mode).toBe(MODE.WALLRUN);
    const z0 = s.p.z;
    s.until(p => p.mode !== MODE.WALLRUN, KEY.FORWARD, NORTH, 100);
    // Most of a second along the wall, 4 m or more, against it.
    expect(z0 - s.p.z).toBeGreaterThan(4);
    expect(s.p.x).toBeCloseTo(36 - PLAYER_R, 1);
    expect(s.ev & EV.WALLRUN_START).toBe(EV.WALLRUN_START);
  });

  it('slides under the lintel on a sprint, and stands again beyond it', () => {
    const s = at(28.8, 8, 25, SOUTH);
    lines.slideE(s);
    expect(s.modes.has(MODE.SLIDE)).toBe(true);
    expect(s.p.z).toBeGreaterThan(46.4);
    expect(onRoof(s.p, 8, E)).toBe(true);
    expect(s.p.mode).toBe(MODE.GROUND);
  });

  it('crosses the beam to the far roof', () => {
    const s = at(41.75, 8, 49);
    lines.beamEG(s);
    expect(onRoof(s.p, 8, G)).toBe(true);
    expect(s.low).toBeGreaterThan(7.9);
  });

  it('flies the whole course from the start: every move, every mode, and ends on the far roof', () => {
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.chasm(s, 'F');
    lines.chasm(s, 'C', { sprint: true, double: 40 });
    lines.alleyCE(s);
    lines.ledgeE(s);
    lines.wallrunE(s);
    lines.slideE(s);
    lines.beamEG(s);
    expect(onRoof(s.p, 8, G)).toBe(true);
    // Never fell to the kill floor: every line was made, not rescued.
    expect(s.low).toBeGreaterThan(7.9);
    // Every mode a runner gets into on foot: RIDE is a rover's seat, CLING the xenomorph's, SWIM
    // Landfall's sea, TOW and DANGLE the ninja's chain; the lines press no crouch before the big
    // drop off the beam, which they take on the feet (HARD), so none rolls; ROOFTOPS has no low
    // obstacle to vault (physics/vault.test.ts has its own).
    const off: number[] = [
      MODE.RIDE,
      MODE.CLING,
      MODE.SWIM,
      MODE.TOW,
      MODE.DANGLE,
      MODE.ROLL,
      MODE.VAULT,
    ];
    expect([...s.modes].sort()).toEqual(
      Object.values(MODE)
        .filter(m => !off.includes(m))
        .sort(),
    );
    // Every event but the respawn (nothing was rescued), the roll (no crouch before the drop) and the vault.
    expect(s.ev).toBe(
      Object.values(EV).reduce((a, b) => a | b, 0) & ~(EV.RESPAWN | EV.ROLL | EV.VAULT),
    );
  });
});

describe('ROOFTOPS, the flags', () => {
  const [red, blue] = teams.map(t => t.base);
  const there = (s: Sim, base: number[]) => touches(s.p, base as [number, number, number]);

  it('can be reached from the other base, and carried back to it, with the moves alone', () => {
    // Red runs the course out to blue's flag; the same player then carries it home the other way.
    const s = Sim.at(world, 0);
    lines.gapAB(s);
    lines.ledgeBC(s);
    lines.chasm(s, 'F');
    s.goTo(blue[0], blue[2]);
    expect(there(s, blue)).toBe(true);
    lines.chasm(s, 'C', { sprint: true, double: 40 });
    lines.dropCB(s);
    lines.gapBA(s);
    s.goTo(red[0], red[2]);
    expect(there(s, red)).toBe(true);
    // Never fell: the way back is made with the moves too, not rescued by a respawn.
    expect(s.low).toBeGreaterThan(9.9);
    expect(s.ev & EV.RESPAWN).toBe(0);
  });
});
