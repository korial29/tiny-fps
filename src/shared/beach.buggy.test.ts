import { describe, expect, it } from 'vitest';
import { BEACH, CAMP, DECKS, HULL, ZED, walked } from './beach';
import { TICK_HZ } from './constants/core';
import { forward } from './physics';
import { ROVER } from './rover/constants';
import { drive } from './rover/drive';
import { park } from './rover/park';
import { KEY } from './types';
import type { Input } from './types';
import { build } from './world';

// Landfall's buggies (the user, 2026-11-27: a buggy for each camp): the rover's chassis, parked
// at each camp. The model is the client's (src/client/buggy/).
const world = build(BEACH);
const input = (keys: number, yaw = 0): Input => ({ seq: 0, keys, yaw, pitch: 0 });
const { A, B, WR } = ROVER;
const MID = ZED / 2;
/** The gallery's floor, the middle section's upper deck. */
const GALLERY = HULL.axis[1] + DECKS[1];

describe("LANDFALL's buggies", () => {
  it('parks one a camp, twins across the centre line, each nose toward the other camp', () => {
    const [red, blue] = BEACH.rovers!;
    expect(BEACH.rovers).toHaveLength(2);
    expect(blue[0]).toBe(red[0]);
    expect(blue[2]).toBe(ZED - red[2]);
    // Red's camp is at the far end (z 209..229): its nose looks to -z, blue's to +z.
    expect(red[2]).toBeGreaterThan(ZED / 2);
    expect(forward(red[3])[1]).toBeCloseTo(-1, 9);
    expect(forward(blue[3])[1]).toBeCloseTo(1, 9);
  });

  it('stands on the camp’s level sand under every wheel, and stays put when nobody drives it', () => {
    for (const [x, , z] of BEACH.rovers!) {
      for (const [dx, dz] of [
        [-B, -A],
        [B, -A],
        [-B, A],
        [B, A],
      ]) {
        expect(walked(x + dx, z + dz)).toBeCloseTo(CAMP, 5);
      }
    }
    const cars = park(world);
    expect(cars).toHaveLength(2);
    for (const r of cars) {
      const [x, z] = [r.x, r.z];
      for (let t = 0; t < 3 * TICK_HZ; t++) {
        drive(r, undefined, world, cars);
      }
      expect(Math.hypot(r.x - x, r.z - z)).toBeLessThan(0.05);
      expect(Math.abs(r.pitch)).toBeLessThan(0.02);
      expect(Math.abs(r.roll)).toBeLessThan(0.02);
      // On its wheels, on the sand.
      expect(r.y).toBeGreaterThan(CAMP + WR);
    }
  });

  it('drives off toward the wreck at full throttle: 20 m and more in 4 s on the sand', () => {
    const cars = park(world);
    const r = cars[0];
    const z = r.z;
    for (let t = 0; t < 4 * TICK_HZ; t++) {
      drive(r, input(KEY.FORWARD, r.yaw), world, cars);
    }
    expect(z - r.z).toBeGreaterThan(20);
  });

  it("drives up red's wing from the sand onto the fairing's ledge, over the breaks and never under them (the user, 2026-11-27)", () => {
    for (const [x, throttle] of [
      [54.5, 1],
      [56.5, 1],
      [55, 0.5],
    ]) {
      const cars = park(world);
      const r = cars[0];
      Object.assign(r, { x, z: 192, y: walked(x, 192) + ROVER.L0 + WR, yaw: 0 });
      let low = Infinity;
      for (let t = 0; t < 8 * TICK_HZ && r.z > 138; t++) {
        drive(r, input(t % 2 < 2 * throttle ? KEY.FORWARD : 0), world, cars);
        if (r.z > 148 && r.z < 165) {
          low = Math.min(low, r.y - walked(r.x, r.z));
        }
      }
      // Up on the wing's middle, metres over the sand; a fall into a break would roll it under.
      expect(low, `from x ${x}`).toBeGreaterThan(2);
      expect(r.z, `from x ${x}`).toBeLessThanOrEqual(138);
      expect(r.y, `from x ${x}`).toBeGreaterThan(8.5);
    }
  });

  it("drives up red's wing, in by the gallery's tear at the root, across under the back and out down blue's wing (the user, 2026-11-30)", () => {
    for (const keys of [KEY.FORWARD, KEY.FORWARD | KEY.SPRINT]) {
      const cars = park(world);
      const r = cars[0];
      const hp = r.hp;
      Object.assign(r, { x: 55.5, z: 195, y: walked(55.5, 195) + ROVER.L0 + WR, yaw: 0 });
      let across: number[] | undefined;
      for (let t = 0; t < 14 * TICK_HZ && r.z > 90; t++) {
        // Up the wing's middle, then right on its first piece toward the root's leading edge, and
        // straight in by the tear.
        const [tx, tz] = r.z > 152 ? [56.5, 152] : r.z > 139 ? [66, 139] : [67.5, 60];
        const yaw = Math.atan2(-(tx - r.x), -(tz - r.z));
        const z = r.z;
        drive(r, input(keys, yaw), world, cars);
        if ((z - MID) * (r.z - MID) <= 0) {
          across = [r.x, r.y];
        }
      }
      // On the centre line, in the gallery: inside the tears, on its floor and under the back.
      expect(across, `keys ${keys}`).toBeDefined();
      const [x, y] = across!;
      expect(x, `keys ${keys}`).toBeGreaterThan(64);
      expect(x, `keys ${keys}`).toBeLessThan(71);
      expect(y, `keys ${keys}`).toBeGreaterThan(GALLERY);
      expect(y, `keys ${keys}`).toBeLessThan(GALLERY + 2);
      expect(r.z, `keys ${keys}`).toBeLessThan(100);
      expect(r.hp, `keys ${keys}`).toBe(hp);
      expect(hp).toBe(10);
    }
  });
});
