import { describe, expect, it } from 'vitest';
import '../../../test/drawn';
import { createBalls } from '../../client/combat/balls';
import { KITS, ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { gravity, spawn } from '../physics';
import { launch, loft } from '../plasma';
import { TICK_HZ } from '../constants/core';
import { build } from '../world';
import { ARROW, ARROW_FALL, ARROW_FULL, ARROW_RANGE, ARROW_SPEED } from './constants';

// The user, 2026-12-14: an arrow flies in a curve. High over the map, so
// that it meets nothing.
const world = build(ROOFTOPS);
const shooter = (power: number, pitch = 0, y = 500) =>
  Object.assign(spawn(1, world, 0, 0, KITS[ROLE.NINJA]), {
    x: 0,
    y,
    z: 0,
    yaw: 0,
    pitch,
    power,
    shots: 7,
    wield: false,
    fists: false,
  });

describe('an arrow in flight', () => {
  it.each([
    [ARROW, 0],
    [ARROW + 1, 1],
    [ARROW_FULL, 2],
  ])('of power %i falls as a real one at its speed', (power, k) => {
    const b = launch(shooter(power));
    const y = b.y;
    for (let t = 0; t < TICK_HZ; t++) {
      loft(world, b, []);
    }
    expect(-b.z).toBeCloseTo(ARROW_SPEED[k], 1);
    expect(y - b.y).toBeGreaterThan(4.7);
    expect(y - b.y).toBeLessThan(5.1);
    // Its head follows its way down.
    expect(b.dy).toBeLessThan(0);
  });

  it('falls half as fast at half gravity', () => {
    const moon = { ...world, def: { ...world.def, gravity: 0.5 } };
    const b = launch(shooter(ARROW_FULL));
    const y = b.y;
    for (let t = 0; t < TICK_HZ; t++) {
      loft(moon, b, []);
    }
    expect(y - b.y).toBeCloseTo(2.45, 0);
  });

  it('ends at its range', () => {
    const b = launch(shooter(ARROW_FULL, 0.3));
    let n = 0;
    for (; b.left > 0 && !b.burst && n < 2000; n++) {
      loft(world, b, []);
    }
    expect(b.left).toBe(0);
    expect(n / TICK_HZ).toBeLessThan((1.3 * ARROW_RANGE) / ARROW_SPEED[2]);
  });

  it.each([15, 22, 35])('meets a mark %i m off, aimed above it as a bot aims', d => {
    const k = d > 22 ? 2 : 1;
    const g = gravity(world) * ARROW_FALL;
    const b = launch(shooter(ARROW + k, Math.atan((g * d) / (2 * ARROW_SPEED[k] ** 2))));
    const y = b.y;
    while (-b.z < d) {
      loft(world, b, []);
    }
    expect(Math.abs(b.y - y)).toBeLessThan(0.15);
  });

  it('is drawn by its shooter where the host flies it', () => {
    const p = shooter(ARROW_FULL, 0.1);
    const balls = createBalls(world);
    balls.fire(p, 0);
    const b = launch(p);
    for (let t = 1; t <= 90; t++) {
      loft(world, b, []);
      const { orbs } = balls.frame((t * 1000) / TICK_HZ, () => undefined);
      expect(orbs).toHaveLength(1);
      // Past the eased start out of the muzzle.
      if (t > 20) {
        expect(Math.hypot(orbs[0].p[0] - b.x, orbs[0].p[1] - b.y, orbs[0].p[2] - b.z)).toBeLessThan(
          0.01,
        );
      }
    }
  });
});
