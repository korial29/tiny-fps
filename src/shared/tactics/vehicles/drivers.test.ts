// The tactics' drivers and pilots on the open maps' own floors, alone with the vehicles' physics.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { openOf } from '../../gen/open';
import type { Vec3 } from '../../nav';
import { onWire } from '../../protocol/input';
import { drive } from '../../rover/drive';
import { park } from '../../rover/park';
import { SHIP } from '../../ship/constants';
import { KEY } from '../../types';
import { build } from '../../world';
import { tacticsFor } from '../buildings/site/brushes';
import { pointsOf } from '../points';
import { CIRCLE, EDGE, LEVELS, WIDE } from './data';
import { gridOf, parkable, roomAt, straight, wayOf } from './grid';
import { createJeep } from './jeep';
import { createPlane } from './plane';
import type { Flight } from './plane';

const SEEDS = [1, 6, 8, 12];
const worldOf = (seed: number) => build(tacticsFor('highline', openOf('highline', seed)!));
const lengthOf = (from: Vec3, way: readonly Vec3[]) =>
  way.reduce(([s, p], q) => [s + Math.hypot(q[0] - p[0], q[2] - p[2]), q] as [number, Vec3], [
    0,
    from,
  ] as [number, Vec3])[0];

describe.each(SEEDS)('a jeep on open Highline %i', seed => {
  const w = worldOf(seed);
  const g = gridOf(w);
  const [red, blue] = [w.def.rovers![0], w.def.rovers![2]].map(([x, y, z]): Vec3 => [x, y, z]);

  it('finds a way to every point and base that keeps its body on wide floor, and no detour', () => {
    for (const to of [...pointsOf('highline', w).map(p => p.at), blue]) {
      const way = wayOf(w, red, to)!;
      let at = red;
      for (const p of way) {
        expect(straight(g, at, p, WIDE)).toBe(true);
        at = p;
      }
      // A building round the point keeps it out: beside it then, within its gunner's reach.
      expect(Math.hypot(at[0] - to[0], at[2] - to[2])).toBeLessThan(11);
      const flat = Math.hypot(at[0] - red[0], at[2] - red[2]);
      expect(lengthOf(red, way)).toBeLessThan(1.5 * flat + 10);
    }
  });

  it('drives there and on, with no crash, no fall and no long stop', () => {
    const jeep = createJeep(w);
    const r = park(w)[0];
    let t = 0;
    let fell = 0;
    const jolts: number[] = [];
    for (const to of [...pointsOf('highline', w).map(p => p.at), blue, red]) {
      const end = wayOf(w, [r.x, r.y, r.z], to)!.at(-1)!;
      let [still, k] = [0, 0];
      for (; Math.hypot(r.x - end[0], r.z - end[2]) > 3 && k < 40 * TICK_HZ; k++, t++) {
        const i = onWire({ ...jeep.think(r, { to }, t, [r]), seq: 0 });
        fell += +drive(r, i, w, [r], j => jolts.push(j));
        still = Math.hypot(r.vx, r.vz) < 1 ? still + 1 : 0;
        expect(still).toBeLessThan(4 * TICK_HZ);
      }
      expect(k).toBeLessThan(40 * TICK_HZ);
    }
    expect([fell, jolts]).toEqual([0, []]);
  });
});

describe('a jeep', () => {
  const w = worldOf(1);
  it('stops within range of a foe it sees, and stands with nothing to do', () => {
    const jeep = createJeep(w);
    const r = park(w)[0];
    const foe = { x: r.x, y: w.def.open!.ground, z: r.z - 15 };
    expect(jeep.think(r, { foe }, 0, [r]).keys).toBe(KEY.JUMP);
    expect(jeep.think(r, {}, 1, [r]).keys).toBe(KEY.JUMP);
  });

  it('turns round between two walls where it has no room to in one go', () => {
    // The gate of open Highline 8 one stood in for 12 s, a wall ahead and one behind.
    const u = worldOf(8);
    const jeep = createJeep(u);
    const r = Object.assign(park(u)[0], { x: 65.7, z: 100.2, yaw: 3.23 });
    let t = 0;
    for (; Math.hypot(r.x - 65.7, r.z - 100.2) < 15 && t < 20 * TICK_HZ; t++) {
      const i = onWire({ ...jeep.think(r, { to: [19.7, 12, 103.3] }, t, [r]), seq: 0 });
      drive(r, i, u, [r]);
    }
    expect(t).toBeLessThan(9 * TICK_HZ);
  });

  it('parks beside a spot it cannot stand on', () => {
    const g = gridOf(w);
    const wall = w.def.brushes.find(
      b => b.max[1] > w.def.open!.ground + 2 && b.max[0] - b.min[0] > 1,
    )!;
    const spot = parkable(g, [wall.min[0] + 0.5, wall.min[1], wall.min[2] + 0.5]);
    expect(roomAt(g, spot[0], spot[2])).toBeGreaterThanOrEqual(WIDE);
  });
});

describe.each(SEEDS)('a plane on open Highline %i', seed => {
  const w = worldOf(seed);
  const { ground } = w.def.open!;
  const { x0, z0, w: wide, l: long } = gridOf(w);
  const mid: Vec3 = [x0 + wide / 2, ground, z0 + long / 2];

  it('takes off, crosses, circles, strikes and lands with no crash, inside the map', () => {
    const plane = createPlane(w, LEVELS[0]);
    const r = park(w)[4];
    const pad = w.def.ships![0];
    let t = 0;
    const jolts: number[] = [];
    const shots: number[] = [];
    const fly = (f: Flight, seconds: number, till: () => boolean = () => false) => {
      let k = 0;
      for (; k < seconds * TICK_HZ && !till(); k++, t++) {
        const i = onWire({ ...plane.think(r, f, t, [r]), seq: 0 });
        if (i.keys & KEY.SPECIAL) {
          shots.push(t);
          r.nades = Math.max(0, (r.nades ?? 0) - 1);
        }
        expect(drive(r, i, w, [r], j => jolts.push(j))).toBe(false);
        expect(r.x > x0 && r.x < x0 + wide && r.z > z0 && r.z < z0 + long).toBe(true);
        expect(r.y).toBeLessThan(ground + 26);
      }
      return k / TICK_HZ;
    };
    // To the far corner, out of the map: over the nearest place inside it.
    const far: Vec3 = [x0 + wide + 50, ground, z0 - 50];
    const over = () => Math.hypot(r.x - (x0 + wide - EDGE), r.z - (z0 + EDGE)) < 3;
    expect(fly({ kind: 'hold', at: far }, 20, over)).toBeLessThan(16);
    expect(r.y).toBeGreaterThan(ground + 18);
    // Round the middle, banked.
    fly({ kind: 'patrol', at: mid }, 14);
    expect(Math.abs(Math.hypot(r.x - mid[0], r.z - mid[2]) - CIRCLE)).toBeLessThan(5);
    expect(Math.abs(r.roll)).toBeGreaterThan(0.2);
    // Four missiles in passes at a foe in the open, its pad's own ground.
    const [x, y, z] = w.def.teams[1].base;
    fly({ kind: 'attack', foe: { x, y, z, vx: 0, vz: 0 } }, 40, () => !r.nades);
    expect(shots).toHaveLength(SHIP.MISSILES);
    // Home.
    expect(fly({ kind: 'land', pad }, 30, () => r.steer < 0)).toBeLessThan(30);
    expect(Math.hypot(r.x - pad[0], r.z - pad[2])).toBeLessThan(1.5);
    expect(jolts).toEqual([]);
  });

  it.each([
    [1, 2],
    [0, 3],
    [2, 0],
  ])('pass one another at levels %i and %i with no crash, head on and across', (a, b) => {
    // Two enemies' levels are 1.5 m apart at the least: banked, their wings met (2026-12-22).
    const jolts: number[] = [];
    const [near, off] = [EDGE, EDGE + 20];
    const ends: [Vec3, Vec3][][] = [
      [
        [
          [mid[0], ground, z0 + near],
          [mid[0], ground, z0 + long - near],
        ],
        [
          [mid[0], ground, z0 + long - near],
          [mid[0], ground, z0 + near],
        ],
      ],
      [
        [
          [mid[0], ground, mid[2] - 40],
          [mid[0], ground, mid[2] + 40],
        ],
        [
          [x0 + off, ground, mid[2]],
          [x0 + wide - off, ground, mid[2]],
        ],
      ],
    ];
    for (const runs of ends) {
      const planes = [a, b].map(l => createPlane(w, LEVELS[l]));
      const fleet = [a, b].map((l, k) =>
        Object.assign(park(w)[4 + k], {
          x: runs[k][0][0],
          y: ground + LEVELS[l],
          z: runs[k][0][2],
        }),
      );
      let nearest = Infinity;
      for (let t = 0; t < 12 * TICK_HZ; t++) {
        const keys = fleet.map((r, k) =>
          onWire({ ...planes[k].think(r, { kind: 'hold', at: runs[k][1] }, t, fleet), seq: 0 }),
        );
        fleet.forEach((r, k) => drive(r, keys[k], w, fleet, j => jolts.push(j)));
        const [p, q] = fleet;
        nearest = Math.min(nearest, Math.hypot(p.x - q.x, p.z - q.z));
      }
      expect(nearest).toBeLessThan(18);
      fleet.forEach((r, k) => {
        expect(Math.hypot(r.x - runs[k][1][0], r.z - runs[k][1][2])).toBeLessThan(5);
      });
    }
    expect(jolts).toEqual([]);
  });
});
