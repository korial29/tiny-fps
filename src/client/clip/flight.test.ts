import { describe, expect, it } from 'vitest';
import { GRAVITY, JUMP_SPEED } from '../../shared/constants/core';
import { flight, fly, landIn } from './flight';

/** A ballistic jump from y = 0 at JUMP_SPEED under `g`, drawn at the frame times `dts`. */
const jump = (g: number, dts: number[], ground?: number) => {
  const f = flight();
  let t = 0;
  const left: number[] = [];
  for (const dt of dts) {
    t += dt;
    const [y, vy] = [JUMP_SPEED * t - (g * t * t) / 2, JUMP_SPEED - g * t];
    left.push(fly(f, true, y, vy, dt, ground) + t);
  }
  return { f, left };
};

describe('the time to the floor', () => {
  it('is the ballistic one', () => {
    expect(landIn(0, JUMP_SPEED, GRAVITY)).toBeCloseTo((2 * JUMP_SPEED) / GRAVITY, 9);
    expect(landIn(5, 0, 10)).toBeCloseTo(1, 9);
  });

  it('foresees the landing on the take-off floor, whatever the frame times', () => {
    const land = (2 * JUMP_SPEED) / GRAVITY;
    const { left } = jump(GRAVITY, [1 / 60, 1 / 30, 1 / 144, 1 / 60, 0.02, 1 / 45, 0.03, 0.01]);
    // Each frame's guess of the landing time, counted from the take-off.
    for (const l of left) {
      expect(Math.abs(l - land)).toBeLessThan(0.02);
    }
  });

  it('measures the gravity of the flight: the moon is half the earth', () => {
    const g = GRAVITY / 2;
    const { f, left } = jump(g, Array(30).fill(1 / 60));
    expect(f.g).toBeCloseTo(g, 3);
    expect(left[left.length - 1]).toBeCloseTo((2 * JUMP_SPEED) / g, 2);
  });

  it('takes a floor the caller found, and is 0 on the floor', () => {
    const f = flight();
    fly(f, true, 2, 0, 1 / 60);
    expect(fly(f, true, 2, -10, 1 / 60, 1)).toBeCloseTo(landIn(1, -10, GRAVITY), 9);
    expect(fly(f, false, 1, 0, 1 / 60)).toBe(0);
    expect(f.t).toBe(-1);
  });

  it('falling below the take-off with no floor found, keeps a step of fall ahead', () => {
    const f = flight();
    fly(f, true, 10, 0, 1 / 60);
    expect(fly(f, true, 9, -5, 1 / 60)).toBeGreaterThan(0.05);
  });
});
