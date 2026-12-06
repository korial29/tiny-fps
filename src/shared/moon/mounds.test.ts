import { describe, expect, it } from 'vitest';
import { NORTH, SOUTH, Sim } from '../../../test/pilot';
import { flying, rover, run } from '../../../test/slope';
import { HOLLOW, LIP, MOON, MOUND, MOUNDS, ZED } from '../moon';
import { S } from './cracks';
import { gap } from './rift';
import { ground } from '../relief';
import { EV, KEY, MODE } from '../types';
import { world, teams, brushes, RILLE0, RILLE1, topAt, at } from '../../../test/moon';

describe('MOON, the field, the mounds and the carved rille', () => {
  /** The lip's z on red's side over x. */
  const lip = (x: number) => RILLE1 + LIP[Math.floor(x)];
  it('carves the lips along a meander: steps of half a metre a metre, at most 6.5 m back, straight only where a crossing or a mound needs it', () => {
    expect(LIP).toHaveLength(160);
    expect(LIP.every(n => (2 * n) % 1 === 0 && n <= 6.5)).toBe(true);
    expect(Math.max(...LIP)).toBeGreaterThan(4);
    // Between the closing ends no step is over half a metre.
    for (let x = 9; x < 152; x++) {
      expect(Math.abs(LIP[x] - LIP[x - 1]), `at ${x}`).toBeLessThanOrEqual(0.5);
    }
    // Not a ruled line: the lip is back from the straight over a quarter of the rille, in three bights and more.
    expect(LIP.filter(n => n > 0).length).toBeGreaterThan(40);
    expect(LIP.filter((n, x) => n > 0 && !(LIP[x - 1] > 0)).length).toBeGreaterThanOrEqual(3);
    // Nowhere narrower than the 16 m it was, but over the last 8 m of each end, as before: 4 m, then 10 m.
    expect(LIP.every((n, x) => n >= 0 || x < 8 || x > 151)).toBe(true);
    expect([LIP[0], LIP[3], LIP[4], LIP[7], LIP[152], LIP[156], LIP[159]]).toEqual([
      -6, -6, -3, -3, -3, -6, -6,
    ]);
    for (const x of [
      12,
      16,
      20,
      23,
      72,
      76,
      80,
      84,
      87,
      124,
      128,
      132,
      ...MOUNDS.flatMap(m => [m - 12, m, m + 7]),
    ]) {
      expect(LIP[x], `at ${x}`).toBe(0);
    }
    // The brushes and the relief follow it, on both sides.
    for (let x = 0.5; x < 160; x += 1) {
      const z = lip(x);
      for (const [u, solid] of [
        [z + 0.2, true],
        [z - 0.2, false],
      ] as [number, boolean][]) {
        for (const v of [u, ZED - u]) {
          const top = topAt(x, v);
          // Past the lip, the void: but the orange spurs, the bridge and the stones stand in it.
          const crossing = (x > 12 && x < 24) || (x > 74 && x < 86) || (x > 126 && x < 135);
          // (A crack cuts it back.)
          const rift = [-0.01, 0.01].some(d =>
            gap(Math.floor((x + d) / S), Math.floor(Math.abs(v - 140) / S)),
          );
          expect(solid ? top >= 0 || rift : top === -Infinity || crossing, `${x}, ${v}`).toBe(true);
          if (!solid && u > RILLE1) {
            expect(ground(world, x, v)).toBe(-Infinity);
          }
        }
      }
    }
  });

  it('digs a hollow in each field: 2 m under the floor, the slab lowered under it, walked in and out of', () => {
    const [hx, hz, deep] = HOLLOW;
    for (const z of [hz, ZED - hz]) {
      expect(ground(world, hx, z)).toBeCloseTo(-deep, 1);
      // The slab is 3 m down under the square, level round it.
      expect(topAt(hx, z)).toBe(-3);
      expect(topAt(hx + 5, z + 11)).toBe(-3);
      expect(topAt(hx - 13, z)).toBe(0);
      for (const [dx, dz] of [
        [12, 0],
        [-12, 0],
        // (Toward the base, short of the front crack 13 m off.)
        [0, 10.5],
        [0, -12],
        [11, 9],
      ]) {
        expect(ground(world, hx + dx, z + dz)).toBeGreaterThanOrEqual(0);
      }
      // Across it on foot: down to the bottom and out, always on the ground.
      // (From 8 m short of its middle: on blue's side 14 m is in the front crack.)
      const s = Sim.at(world).put(hx, ground(world, hx, z - 8), z - 8, SOUTH);
      let low = 0;
      // (To 8 m past its middle: the front crack is 13 m further.)
      for (let n = 0; n < 300 && s.p.z < z + 8; n++) {
        s.step(KEY.FORWARD, SOUTH);
        expect(s.p.mode).toBe(MODE.GROUND);
        // On the ground, or on the slab's edge a hair over it.
        expect(Math.abs(s.p.y - ground(world, s.p.x, s.p.z))).toBeLessThan(0.05);
        low = Math.min(low, s.p.y);
      }
      expect(s.p.z).toBeGreaterThan(z + 7.9);
      expect(low).toBeLessThan(-1.8);
    }
    // No pack, rack, spawn or rover within 4 m of it.
    const things = [
      ...MOON.packs!,
      ...MOON.ammo!,
      ...MOON.cells!,
      ...MOON.rovers!,
      ...teams.flatMap(t => t.spawns),
    ];
    expect(things.some(([x, , z]) => Math.hypot(x - hx, Math.abs(z - 140) + 140 - hz) < 14)).toBe(
      false,
    );
  });

  it('has two mounds a side by the rille, 21 degrees up to the lip, a sill under each lip no higher than the ground', () => {
    expect(MOUNDS).toHaveLength(2);
    for (const x of MOUNDS) {
      expect(Math.abs(x - 80)).toBeGreaterThan(25);
      for (const side of [1, -1]) {
        const g = (zf: number, dx = 0) => ground(world, x + dx, 140 + side * zf);
        expect(g(8)).toBe(MOUND);
        expect(g(16)).toBe(0);
        const angle = (Math.atan((g(8) - g(16)) / 8) * 180) / Math.PI;
        expect(angle).toBeGreaterThan(15);
        expect(angle).toBeLessThan(22);
        // 8 m wide, then 8 m of flank; a flat run-up behind it.
        expect([g(8, 4), g(8, -4), g(8, 11.9) < 0.1, g(8, -11.9) < 0.1]).toEqual([
          MOUND,
          MOUND,
          true,
          true,
        ]);
        // (To the front crack's hills.)
        for (let zf = 16; zf < 52; zf += 2) {
          expect(g(zf, 3)).toBe(0);
          expect(g(zf, -3)).toBe(0);
        }
      }
    }
    const sills = brushes.filter(
      // The rille, not the slices of the domes' walls.
      b =>
        b.ghost && b.min[1] === 0 && b.max[2] - b.min[2] === 0.5 && Math.abs(b.min[2] - 140) < 40,
    );
    // Seven under the west mound, five under the east one, whose flank stops at the closing end.
    expect(sills).toHaveLength(2 * (7 + 5));
    for (const b of sills) {
      for (const bx of [b.min[0], (b.min[0] + b.max[0]) / 2, b.max[0]]) {
        for (const bz of [b.min[2] + 1e-3, b.max[2] - 1e-3]) {
          // Under the ground, by less than a step where a body would come in.
          const g = ground(world, bx, bz < 140 ? Math.min(bz, RILLE0) : Math.max(bz, RILLE1));
          expect(b.max[1]).toBeLessThanOrEqual(g + 1e-6);
        }
      }
      expect(
        at((b.min[0] + b.max[0]) / 2, b.min[2] < 140 ? RILLE0 : RILLE1) - b.max[1],
      ).toBeLessThan(1);
    }
  });

  /** A rover driven flat out from (x, z0 from the line, on `side`) at the rille: whether it fell, and how far past the line it first came down. */
  const leap = (x: number, zf: number, side: number) => {
    const yaw = side > 0 ? NORTH : SOUTH;
    const r = rover(world, x, 140 + side * zf, yaw);
    let [fell, down, tilt] = [false, 0, 0];
    for (let k = 0; k < 900 && !fell && side * (r.z - 140) > -60; k++) {
      fell = run(r, world, 1, KEY.FORWARD, yaw);
      const past = -side * (r.z - 140);
      tilt = past > 8 ? Math.max(tilt, Math.abs(r.roll), Math.abs(r.pitch)) : tilt;
      down = !down && past > 8 && !flying(r, world) ? past : down;
    }
    return { fell, down, tilt, r };
  };

  it('lets a rover at speed fly the rille off each mound, from either side, and land on its wheels', () => {
    for (const x of MOUNDS) {
      for (const side of [1, -1]) {
        // 50 m of run-up: it lands on the far mound or behind it, upright, and drives on.
        const { fell, down, tilt, r } = leap(x, 58, side);
        expect(fell, `mound ${x}, side ${side}`).toBe(false);
        expect(down).toBeGreaterThan(8);
        expect(tilt).toBeLessThan(0.7);
        expect(Math.abs(r.roll)).toBeLessThan(0.2);
        expect(r.y).toBeLessThan(2);
        // From 20 m it is too slow: it falls in the rille, under the kill floor, to be parked again.
        expect(leap(x, 28, side).fell).toBe(true);
      }
    }
    // And off the flat lip between them, flat out, it falls.
    expect(leap(118, 58, 1).fell).toBe(true);
  });

  /** A sprint at the rille from (x, 172) on red's side, `deg` off north, a jump at the lip, no dash, no second jump: whether he stands on blue's side. */
  const hops = (x: number, deg: number) => {
    const yaw = (deg * Math.PI) / 180;
    const s = Sim.at(world).put(x, Math.max(ground(world, x, 172), 0), 172, yaw);
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
    let t = -1;
    for (let k = 0; k < 600; k++) {
      const [u, v] = [s.p.x + fx * 0.35, s.p.z + fz * 0.35];
      // (On red's side: past the bridge the rift's cracks are not the rille.)
      const edge =
        t < 0 && s.p.z > 140 && s.p.ground && ground(world, u, v) === -Infinity && topAt(u, v) < 0;
      t = edge ? k : t;
      s.step(KEY.FORWARD | KEY.SPRINT | (edge ? KEY.JUMP : 0), yaw);
      if (s.ev & EV.RESPAWN) {
        return false;
      }
      if (t >= 0 && k > t + 3 && s.p.ground) {
        return s.p.z < RILLE0 + 0.5;
      }
    }
    return false;
  };

  it('keeps a plain sprint and jump short of the far lip all along the rille, but off a mound and at the closing ends', () => {
    const over: number[] = [];
    for (let x = 2; x < 160; x += 2) {
      if (hops(x, 0)) {
        over.push(x);
      }
    }
    // Straight across: only where the two ends close to 4 m (no boulder stands at the east end any more).
    expect(over).toEqual([2, 158]);
    // Off a mound, aslant: from 3 m up he reaches the lower lip beside the far mound. New with the mounds.
    for (const x of MOUNDS) {
      const ways = [-50, -40, -30, -20, -10, 10, 20, 30, 40, 50];
      expect(ways.some(d => hops(x, d) || hops(x + 3, d) || hops(x - 3, d))).toBe(true);
    }
    // Not from the flat lip, at any slant. (From x 100, 20 degrees west, the field stone at (97.5, 166) is in the way:
    // without it he would clear the rille by the bridge's east end.)
    for (const x of [100, 118]) {
      expect([-20, -10, 10, 20].some(d => hops(x, d))).toBe(false);
    }
  });
});
