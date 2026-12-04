// The kusarigama's chain on a wall (shared/ninja/grapple.ts), as the balls draw it.
import { describe, expect, it } from 'vitest';
import { INTERP_DELAY } from '../../shared/constants/core';
import { HOOK, HOOK_BACK, HOOK_FAST, HOOK_OUT, TOW_OUT } from '../../shared/ninja/constants';
import { STILL } from '../../shared/physics';
import type { Ball, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { createBalls } from './balls';
import type { Vec3 } from '../mesh';

const WORLD = build({
  brushes: [{ min: [-9, 0, -17], max: [9, 8, -16], top: 0, side: 0 }],
  teams: [
    { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
    { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
  ],
  floor: -25,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const HAND = (): Vec3 => [0, 1.6, 0];
const BITE: Vec3 = [0, 1.59375, -16];
const there = (16 / HOOK_OUT) * 1000;
const ball = (power: number, z = -16): Ball => ({
  ...{ id: 1, by: 1, x: 0, y: BITE[1], z, dx: 0, dy: 0, dz: -1 },
  ...{ burst: false, power },
});

describe('the chain on a wall', () => {
  it('flies the own one out to the point at once, bites there once and stays till the host brings it back', () => {
    const b = createBalls(WORLD);
    const p = { ...STILL, id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, shots: 1, power: HOOK };
    const [biteX, biteY, biteZ] = BITE;
    b.fire({ ...p, tow: TOW_OUT, biteX, biteY, biteZ } as PlayerState, 0);
    expect(b.frame(there / 2, HAND).orbs[0]).toMatchObject({ power: HOOK });
    let bites = 0;
    for (let t = there + 20; t < there + 1500; t += 20) {
      b.snapshot([ball(HOOK_FAST)], 1, t);
      const [o] = b.frame(t, HAND).orbs;
      expect(o.power).toBe(HOOK_FAST);
      expect(o.p[2]).toBeCloseTo(-16, 1);
      bites += b.bounced().length;
    }
    expect(bites).toBe(1);
    b.snapshot([ball(HOOK_BACK)], 1, 2000);
    expect(b.frame(2100, HAND).orbs[0].p[2]).toBeGreaterThan(-15);
  });

  it('draws another’s reach it as late as he is drawn, and stay', () => {
    const b = createBalls(WORLD);
    b.snapshot([ball(HOOK, -12)], 2, 0);
    const bites = [];
    let last = 0;
    for (let t = 100; t < 900; t += 20) {
      b.snapshot([ball(HOOK_FAST)], 2, t);
      const [o] = b.frame(t, HAND).orbs;
      last = o ? o.p[2] : last;
      expect(last).toBeGreaterThanOrEqual(-16.01);
      if (b.bounced().length) {
        bites.push(t);
      }
    }
    expect(last).toBeCloseTo(-16, 3);
    expect(bites).toEqual([100 + INTERP_DELAY]);
  });

  it('brings the own one back as soon as he lets go, before the host’s word', () => {
    const b = createBalls(WORLD);
    const p = { ...STILL, id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, shots: 1, power: HOOK };
    const [biteX, biteY, biteZ] = BITE;
    b.fire({ ...p, tow: TOW_OUT, biteX, biteY, biteZ } as PlayerState, 0);
    b.frame(there + 20, HAND);
    b.free(1, there + 40);
    // The host still has it on the wall.
    b.snapshot([ball(HOOK_FAST)], 1, there + 60);
    const [o] = b.frame(there + 240, HAND).orbs;
    expect(o.power).toBe(HOOK_BACK);
    expect(o.p[2]).toBeGreaterThan(-14);
    expect(b.frame(there + 2000, HAND).orbs).toEqual([]);
  });

  it('never draws another’s past the hand it comes back to', () => {
    const b = createBalls(WORLD);
    const back = { dx: 0, dy: 0, dz: 1 };
    b.snapshot([{ ...ball(HOOK_BACK, -1), ...back }], 2, 0);
    b.frame(INTERP_DELAY, HAND);
    b.snapshot([{ ...ball(HOOK_BACK, 0), ...back, burst: true }], 2, 60);
    for (let t = 60; t < 400; t += 10) {
      for (const o of b.frame(t, HAND).orbs) {
        expect(o.p[2]).toBeLessThanOrEqual(0.001);
      }
    }
  });
});
