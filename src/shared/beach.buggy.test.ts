import { describe, expect, it } from 'vitest';
import { BEACH, CAMP, ZED, walked } from './beach';
import { TICK_HZ } from './constants';
import { forward } from './physics';
import { ROVER, drive, park } from './rover';
import { KEY } from './types';
import type { Input } from './types';
import { build } from './world';

// Landfall's buggies (the user, 2026-11-27: a buggy for each camp): the rover's chassis, parked
// at each camp. The model is the client's (src/client/buggy/).
const world = build(BEACH);
const input = (keys: number, yaw = 0): Input => ({ seq: 0, keys, yaw, pitch: 0 });
const { A, B, WR } = ROVER;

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

  it("climbs the burnt piece of wing from the sand onto the back and ends on blue's side, at a run (the user, 2026-11-30)", () => {
    for (const keys of [KEY.FORWARD, KEY.FORWARD | KEY.SPRINT]) {
      const cars = park(world);
      const r = cars[0];
      const hp = r.hp;
      Object.assign(r, { x: 55.5, z: 195, y: walked(55.5, 195) + ROVER.L0 + WR, yaw: 0 });
      let peak = -Infinity;
      let slow = Infinity;
      for (let t = 0; t < 14 * TICK_HZ && r.z > 90; t++) {
        // Steers onto the piece's axis by the wing's tip, then straight across the back.
        const [tx, tz] = r.z > 150 ? [60.25, 145] : [60.25, 60];
        const yaw = Math.atan2(-(tx - r.x), -(tz - r.z));
        drive(r, input(keys, yaw), world, cars);
        peak = Math.max(peak, r.y);
        // On the slope itself: a slope too steep stops a buggy like a wall.
        if (r.z < 140 && r.z > 128) {
          slow = Math.min(slow, Math.hypot(r.vx, r.vz));
        }
      }
      expect(peak, `keys ${keys}`).toBeGreaterThan(13.2);
      expect(r.z, `keys ${keys}`).toBeLessThan(100);
      // Sprinting it keeps 17 m/s; without, the wing's own climb has slowed it to about 5 m/s before.
      expect(slow, `keys ${keys}`).toBeGreaterThan(keys & KEY.SPRINT ? 12 : 4);
      expect(r.hp, `keys ${keys}`).toBe(hp);
      expect(hp).toBe(10);
    }
  });
});
