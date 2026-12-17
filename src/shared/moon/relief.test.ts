import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { EAST, NORTH, SOUTH, Sim, WEST, toward } from '../../../test/pilot';
import { checksum, nodes, off, reach, squares } from '../../../test/relief';
import { DASH_SPEED } from '../constants/movement';
import { STEP_H, TICK_HZ } from '../constants/core';
import { HOLLOW, LAYOUT, LIP, MOON, ZED } from '../moon';
import { S } from './cracks';
import { gap } from './rift';
import { ground } from '../relief';
import { EV, KEY, MODE } from '../types';
import { build, hidden, ray } from '../world';
import { world, teams, brushes, RILLE0, RILLE1, topAt, relief, at } from '../../../test/moon';

type P3 = [number, number, number];

describe('MOON, the relief round the arena', () => {
  it('is a 4 m lattice over an ellipse of 600 by 720 m, with no ground in the rille nor in the notches of its lips', () => {
    expect(MOON.relief).toMatchObject({
      hole: [0, RILLE0, 160, RILLE1],
      bound: [80, 140, 300, 360],
      cell: 4,
    });
    expect([relief.x0, relief.z0, relief.nx, relief.nz]).toEqual([-220, -220, 151, 181]);
    // Over the rille and its notches the brushes are the floor, and the void stays open.
    // (The deepest notch of the meander where no crack opens it further.)
    const deepest = LIP.findIndex((n, x) => n === Math.max(...LIP) && !gap(2 * x, 2 * (8 + n) + 1));
    for (const [x, z] of [
      [80, 140],
      [1, 140],
      [159.9, 132.1],
      [deepest + 0.5, 148.2],
      [deepest + 0.5, 148 + LIP[deepest] - 0.1],
      [deepest, 149],
      [deepest + 0.5, 132 - LIP[deepest] + 0.1],
    ]) {
      expect(ground(world, x, z), `${x}, ${z}`).toBe(-Infinity);
    }
    expect(ground(world, deepest + 0.5, 148 + LIP[deepest] + 0.1)).toBe(0);
    // Everywhere else in the arena there is ground, on the slabs or over them, but in the hollow.
    for (let x = 1.5; x < 160; x += 3) {
      for (let z = 1.5; z < ZED; z += 3) {
        const g = ground(world, x, z);
        const zf = Math.abs(z - 140);
        const notch = zf >= 8 && zf <= 8 + LIP[Math.floor(x)];
        const bowl = Math.hypot(x - HOLLOW[0], zf + 140 - HOLLOW[1]) < 14;
        // (A pit's edge has no ground either: the cells each side of the point.)
        const rift = [-0.01, 0.01].some(d =>
          [-0.01, 0.01].some(e => gap(Math.floor((x + d) / S), Math.floor((zf + e) / S))),
        );
        expect(g === -Infinity ? zf < 8 || notch || rift : g >= 0 || bowl, `${x}, ${z}`).toBe(true);
      }
    }
    expect(ground(world, 0, 140)).toBe(0);
    expect(ground(world, 160, ZED)).toBe(0);
    // A pit for each rectangle of the rift's open cells past the rille (the notches, the cracks,
    // the sinkholes) and its twin, all behind the lips.
    expect(relief.pits.length).toBeGreaterThan(40);
    expect(relief.pits.length % 2).toBe(0);
    expect(relief.pits.every(([, z0, , z1]) => z0 >= 148 || z1 <= 132)).toBe(true);
    expect(relief.pits.every(([x0, z0, x1, z1]) => x0 < x1 && z0 < z1)).toBe(true);
  });

  it('is exactly 0 on the edge of the arena, rough but within 0.6 m for 12 m round it, and rolls beyond', () => {
    let [rolls, bumps] = [0, 0];
    const apron: number[] = [];
    const edge = nodes(relief).filter(([x, z, h]) => {
      const d = off(x, z);
      rolls = Math.max(rolls, d > 12 && d < 60 ? Math.abs(h) : 0);
      if (d > 0 && d <= 12) {
        apron.push(h);
        bumps += Math.abs(h) > 0.1 ? 1 : 0;
      }
      return !d && (x === 0 || x === 160 || z === 0 || z === ZED) && !Object.is(h, 0);
    });
    // The slabs end on the edge: the ground meets them there.
    expect(edge).toEqual([]);
    expect(Math.max(...apron.map(Math.abs))).toBeLessThan(0.6);
    // No longer a level apron: a node in six and more stands 10 cm off the floor.
    expect(bumps / apron.length).toBeGreaterThan(0.16);
    expect(rolls).toBeGreaterThan(3);
    // Between the nodes of the edge too, corners included.
    for (const [x, z] of [
      [0, 50.5],
      [160, 277],
      [80.4, 0],
      [0, 280],
    ]) {
      expect(at(x, z)).toBe(0);
    }
  });

  it('is the same on both sides of the centre line', () => {
    const { nx, nz, h } = relief;
    let odd = 0;
    for (let n = 0; n < h.length; n++) {
      odd += h[n] === h[(n % nx) + (nz - 1 - Math.floor(n / nx)) * nx] ? 0 : 1;
    }
    expect(odd).toBe(0);
    for (const [x, z] of [
      [-100.25, 17.75],
      [301.125, 333.875],
      [10, -150],
      [250, 139.5],
    ]) {
      expect(at(x, z)).toBe(at(x, ZED - z));
    }
  });

  it('is never steeper than 38 degrees where a body can stand, node to node or on a triangle', () => {
    let [edge, slant] = [0, 0];
    for (const [, , a, b, c, d] of squares(relief)) {
      edge = Math.max(edge, ...[b - a, c - a, d - b, d - c].map(v => Math.abs(v) / relief.cell));
      // The two triangles ground() stands on: (a, b, d) and (a, c, d).
      slant = Math.max(slant, Math.hypot(b - a, d - b), Math.hypot(d - c, c - a));
    }
    expect(edge).toBeLessThanOrEqual(0.78);
    expect(slant / relief.cell).toBeLessThanOrEqual(0.78);
    // A step of DASH_SPEED / TICK_HZ up the steepest of it is within STEP_H.
    expect((DASH_SPEED / TICK_HZ) * 0.78).toBeLessThan(STEP_H);
    // And it is not a plain: the ramps and the bowls are steeper than 25 degrees somewhere.
    expect(edge).toBeGreaterThan(0.47);
  });

  it('stays 5 m above the kill floor and under 25 m inside the bound, where the crater wall is 15 to 23 m up', () => {
    const inside = nodes(relief).filter(([x, z]) => reach(relief, x, z) <= 1);
    const hs = inside.map(n => n[2]);
    expect(Math.min(...hs)).toBeGreaterThan(MOON.floor + 5);
    expect(Math.min(...hs)).toBeLessThan(-8);
    expect(Math.max(...hs)).toBeLessThan(25);
    const wall = inside.filter(([x, z]) => reach(relief, x, z) > 0.985).map(n => n[2]);
    expect(wall.length).toBeGreaterThan(200);
    expect(Math.min(...wall)).toBeGreaterThan(15);
    expect(Math.max(...wall)).toBeLessThan(23);
    // Past the bound it climbs on to a crest a body in the crater never sees over: 28 to 48 m, under the ranges drawn far behind it.
    expect(relief.top).toBeGreaterThan(40);
    expect(relief.top).toBeLessThan(50);
  });

  it('builds the same lattice on every engine: no Math.sin, cos, pow or ** in it, its bits pinned', () => {
    for (const file of ['../moon.ts', '../relief.ts']) {
      const src = readFileSync(new URL(file, import.meta.url), 'utf8').replace(
        /\/\*[^]*?\*\/|\/\/.*/g,
        '',
      );
      expect(
        src.match(/\*\*|Math\.(?!imul|sqrt|abs|min|max|floor|ceil|round|PI)\w+/g) ?? [],
      ).toEqual([]);
    }
    expect(checksum(relief)).toBe(1736630653);
  });

  it('keeps every spawn, flag base, rack and pack on flat ground: the relief is exactly 0 under each', () => {
    const points = [
      ...teams.flatMap(t => [t.base, ...t.spawns, t.rack!, t.blade!, t.rail!, t.rifle!, t.flak!]),
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
    ];
    expect(points).toHaveLength(2 * 14 + 23);
    for (const [x, , z] of points) {
      // The cell on the bridge is over the rille.
      expect(ground(world, x, z), `${x}, ${z}`).toBe(z === ZED / 2 ? -Infinity : 0);
      for (const [dx, dz] of [
        [1.5, 0],
        [-1.5, 0],
        [0, 1.5],
        [0, -1.5],
      ]) {
        expect(at(x + dx, z + dz)).toBe(0);
      }
    }
  });

  it('leaves a lane round each end of the rille: level by the centre line, within 0.6 m for 12 m, within a metre for 20', () => {
    for (let z = 100; z <= 180; z += 2) {
      for (const x of [-19, -16, -13, 173, 176, 179]) {
        expect(Math.abs(ground(world, x, z))).toBeLessThan(1);
      }
      for (const x of [-11, -6, -1, 161, 166, 171]) {
        expect(Math.abs(ground(world, x, z))).toBeLessThan(0.6);
        // Level where the rille's ends close, 5 m each side of the centre line: the plugs are under it.
        if (Math.abs(z - ZED / 2) < 5) {
          expect(ground(world, x, z)).toBe(0);
        }
      }
    }
  });

  it('has at least four jump ramps, 15 to 25 degrees over 16 m, 12 m wide, with a flat lip and a drop behind it', () => {
    const { ramps } = LAYOUT;
    expect(ramps.length).toBeGreaterThanOrEqual(4);
    for (const [x, z, ax, az] of ramps) {
      const g = (along: number, across = 0) =>
        ground(world, x + along * ax + across * az, z + along * az - across * ax);
      const [foot, lip] = [g(-16), g(0)];
      const angle = (Math.atan((lip - foot) / 16) * 180) / Math.PI;
      expect(angle, `ramp at ${x}, ${z}`).toBeGreaterThan(15);
      expect(angle).toBeLessThan(25);
      // A straight run-up, as high across 12 m, and the ground 4 m lower 16 m past the lip.
      expect(Math.abs(g(-8) - (foot + lip) / 2)).toBeLessThan(0.7);
      expect(Math.min(g(0, -6), g(0, 6))).toBeGreaterThan(lip - 1.2);
      // The lip is flat for 4 m, for a rover's belly, then drops.
      // (The west ramp's lip is on the Bowl's rim, which wanders.)
      expect(Math.abs(g(4) - lip)).toBeLessThan(0.75);
      expect(g(16)).toBeLessThan(lip - 4);
      // Each has its twin across the line.
      expect(
        ramps.some(
          r =>
            (r[0] === x && r[1] === ZED - z && r[2] === ax && r[3] === -az) || (!az && r[1] === z),
        ),
      ).toBe(true);
    }
  });

  it('has landmarks to drive to: the Bowl and its wreck, the ridge, the dishes on their hill, the boulder field', () => {
    // The Bowl, 92 m across, west on the centre line: its floor 5 m and more down, the wreck on it.
    const [bx, bz] = LAYOUT.wreck;
    const bowl = { x: LAYOUT.bowls[0][0] };
    expect(bz).toBe(ZED / 2);
    expect(Math.abs(bx - bowl.x)).toBeLessThan(5);
    expect(at(bowl.x, bz)).toBeLessThan(-5);
    expect(topAt(bx, bz)).toBeCloseTo(at(bx, bz) + 3.5, 9);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0.6, 0.8],
    ]) {
      // The crest that way, 40 to 56 m out: the rim wanders.
      const crest = Math.max(
        ...[40, 43, 46, 49, 52, 55].map(d => at(bowl.x + dx * d, bz + dz * d)),
      );
      expect(crest).toBeGreaterThan(at(bowl.x, bz) + 5.5);
    }
    // The ridge, east: 10 m and more over the ground 40 m either side of it, for 130 m along the line.
    for (const z of [80, 140, 200]) {
      expect(at(248, z)).toBeGreaterThan(Math.max(at(208, z), at(288, z)) + 8);
    }
    // The dishes stand on a hill 8 m over the lane; each dish has its ghost on the ground. The boulder field is pebbles now, with no ghost.
    const { dishes } = LAYOUT;
    expect(dishes.length).toBe(6);
    for (const [x, z] of dishes) {
      expect(at(x, z)).toBeGreaterThan(at(x, z < 140 ? -10 : 290) + 7);
    }
    const lumps = dishes.map(([x, z]) => [x, z, 6]);
    for (const [x, z, up] of lumps) {
      // The tallest ghost over it: a rock's main block, a mast.
      const b = brushes
        .filter(c => c.ghost && c.min[0] < x && x < c.max[0] && c.min[2] < z && z < c.max[2])
        .sort((p, q) => q.max[1] - p.max[1])[0];
      expect(b, `a ghost at ${x}, ${z}`).toBeDefined();
      expect(b!.max[1]).toBeCloseTo(at(x, z) + up, 9);
      // Its foot is under the ground at every corner.
      for (const cx of [b!.min[0], b!.max[0]]) {
        for (const cz of [b!.min[2], b!.max[2]]) {
          expect(b!.min[1]).toBeLessThan(at(cx, cz) - 1);
        }
      }
      expect(reach(relief, x, z)).toBeLessThan(0.78);
      expect(off(x, z)).toBeGreaterThan(12);
    }
  });
});

describe('MOON, the relief with the real physics', () => {
  it('stops a shot on the ridge and on a mound of the field, and takes no sample for one that stays in the rille', () => {
    const o: P3 = [165, 6, 140];
    const t = ray(world, o, [1, 0, 0], 300);
    expect(t).toBeGreaterThan(47);
    expect(t).toBeLessThan(83);
    expect(ground(world, 165 + t, 140)).toBeCloseTo(6, 1);
    expect(hidden(world, o, [300, 6, 140])).toBe(true);
    expect(hidden(world, o, [200, 6, 140])).toBe(false);
    let reads = 0;
    const counted = {
      ...world,
      get relief() {
        reads++;
        return relief;
      },
    };
    const flat = build({ ...MOON, relief: undefined });
    // Along the rille, in it: the hole, where no sample is taken.
    for (const [from, d] of [
      [
        [10, -5, 140],
        [1, 0, 0],
      ],
      [
        [150, -2, 134],
        [-0.8, 0, 0.6],
      ],
    ] as [P3, P3][]) {
      expect(ray(counted, from, d, 12)).toBe(ray(flat, from, d, 12));
    }
    // ray() and trace() look for the relief once each, ground() never.
    expect(reads).toBe(4);
    // In the field, shots 0.8 m up that the flat floor lets by stop on a mound.
    let stopped = 0;
    for (let x = 10; x < 160; x += 10) {
      const low: [P3, P3] = [
        [x, 0.8, 200],
        [0, 0, -1],
      ];
      stopped += ray(flat, ...low, 40) === 40 && ray(world, ...low, 40) < 40 ? 1 : 0;
    }
    expect(stopped).toBeGreaterThan(2);
  });

  it('lets a runner walk off the arena onto the ground and back, all along its edge between the boulders', () => {
    /** The first lane from (x, z), stepping 1 m along the edge, that no boulder's ghost box comes within a metre of. */
    const lane = (x: number, z: number, yaw: number): [number, number] => {
      const across = yaw === WEST || yaw === EAST;
      for (let d = 0; ; d++) {
        const [u, w] = across ? [x, z + d] : [x + d, z];
        const hit = brushes.some(
          b =>
            b.ghost &&
            b.max[1] > 0 &&
            b.min[1] <= 0 &&
            // In the 1 m wide lane, within 15 m of the edge it starts by.
            (across
              ? b.min[2] < w + 1 && b.max[2] > w - 1 && Math.abs((b.min[0] + b.max[0]) / 2 - x) < 15
              : b.min[0] < u + 1 &&
                b.max[0] > u - 1 &&
                Math.abs((b.min[2] + b.max[2]) / 2 - z) < 15),
        );
        if (!hit) {
          // Never far: the boulders leave most of the edge open.
          expect(d).toBeLessThan(12);
          return [u, w];
        }
      }
    };
    for (const [x0, z0, yaw] of [
      [3, 40, WEST],
      [3, 240, WEST],
      [157, 100, EAST],
      [157, 190, EAST],
      [20, 3, NORTH],
      [140, 3, NORTH],
      [20, 277, SOUTH],
      [150, 277, SOUTH],
    ]) {
      const [x, z] = lane(x0, z0, yaw);
      const s = Sim.at(world).put(x, 0, z, yaw);
      let out = 0;
      for (const way of [yaw, yaw + Math.PI]) {
        for (let n = 0; n < 200; n++) {
          s.step(KEY.FORWARD | KEY.SPRINT, way);
          expect(s.p.mode, `from ${x}, ${z}, step ${n}`).toBe(MODE.GROUND);
          // On the arena's floor, then on the ground.
          const g = ground(world, s.p.x, s.p.z);
          // (A foot on the last slab while the ground just off it dips: a few centimetres.)
          expect(Math.abs(s.p.y - (g === -Infinity ? 0 : g))).toBeLessThan(0.06);
          out = Math.max(out, off(s.p.x, s.p.z));
        }
      }
      expect(out).toBeGreaterThan(15);
      expect(Math.hypot(s.p.x - x, s.p.z - z)).toBeLessThan(8);
      expect(s.ev & (EV.JUMP | EV.RESPAWN)).toBe(0);
    }
    // And round the end of the rille, over its plug: on his feet all the way, over hummocks and pans of half a metre at most.
    const s = Sim.at(world).put(-3, 0, 120, SOUTH);
    s.run(480, KEY.FORWARD, SOUTH);
    expect(s.p.z).toBeGreaterThan(160);
    expect(s.modes.size).toBe(1);
    expect(s.low).toBeGreaterThan(-0.6);
    expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z))).toBeLessThan(0.06);
  });

  it('stops a runner at the bound, up on the crater wall', () => {
    for (const [x, z] of [
      [-205, 140],
      [365, 140],
      [80, 485],
      [-120, -100],
    ]) {
      const yaw = toward(80, 140, x, z);
      const s = Sim.at(world).put(x, ground(world, x, z), z, yaw);
      for (let n = 0; n < 500; n++) {
        s.step(KEY.FORWARD | KEY.SPRINT, yaw);
        expect(s.p.mode).toBe(MODE.GROUND);
      }
      const k = reach(relief, s.p.x, s.p.z);
      expect(k, `from ${x}, ${z}`).toBeGreaterThan(0.999);
      expect(k).toBeLessThan(1.001);
      expect(s.p.y).toBeCloseTo(ground(world, s.p.x, s.p.z), 3);
      expect(s.p.y).toBeGreaterThan(15);
      expect(s.ev & EV.RESPAWN).toBe(0);
    }
  });
});
