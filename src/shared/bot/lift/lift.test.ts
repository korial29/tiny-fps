// Lift.ride()'s ends of a lift, on a car moved by hand (bot/lift/).
import { describe, expect, it } from 'vitest';
import { NOBODY } from '../../types';
import type { Rover } from '../../types';
import type { Vec3 } from '../../nav';
import { LIFT } from './data';
import { Lift } from '.';

const GOAL: Vec3 = [200, 0, 0];
/** A car at x heading east (+x) at `vx` m/s, driven by player 1. */
const car = (x: number, vx: number) =>
  ({ x, y: 0, z: 0, vx, vy: 0, vz: 0, yaw: (3 * Math.PI) / 2, driver: 1, wreck: 0 }) as Rover;

/** The tick (from 0) it asks out on, the car moved by `move` each tick; -1 within `n`. */
const outAt = (move: (r: Rover, t: number) => void, n = 2000, r = car(0, 10)): number => {
  const lift = new Lift();
  for (let t = 0; t < n; t++) {
    move(r, t);
    if (lift.ride(r, GOAL)) {
      return t;
    }
  }
  return -1;
};

describe('a lift ends', () => {
  it('near the goal, not before', () => {
    const t = outAt(r => (r.x += 10 / 60));
    expect(200 - (t * 10) / 60).toBeLessThan(LIFT.END + 0.2);
    expect(200 - (t * 10) / 60).toBeGreaterThan(LIFT.END - 0.2);
  });

  it('after AWAY ticks heading away from the goal, not at once', () => {
    // 117 degrees off it: south-west.
    const t = outAt(r => Object.assign(r, { vx: -5, vz: 10, x: r.x - 5 / 60, z: r.z + 10 / 60 }));
    expect(t).toBe(LIFT.AWAY);
  });

  it('after STILL ticks parked, or when the driver gets out', () => {
    expect(outAt(() => {}, 2000, car(0, 0))).toBe(LIFT.STILL);
    expect(outAt((r, t) => (r.driver = t === 30 ? NOBODY : r.driver))).toBe(30);
  });

  it('once the car turns back LOSE metres past its nearest', () => {
    // East for 50 m, then straight back west.
    const t = outAt((r, k) => {
      r.vx = k < 300 ? 10 : -10;
      r.x += r.vx / 60;
    });
    expect(t).toBeGreaterThan(300);
    expect(t).toBeLessThan(300 + LIFT.AWAY);
  });
});
