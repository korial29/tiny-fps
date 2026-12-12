import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { createTracer } from '../beams';
import type { Vec3 } from '../mesh';
import type { Burst } from './balls';
import { burstAll } from './bursts';
import { struck } from './impact';
import { ROUND } from './pistol';
import { WORLD, player } from './testing';

/** Balls of strength `power` flying +z that burst on a man facing them, each `gap` ms apart. */
const shot = (power: number, n = 1, gap = 50) => {
  const audio = { play: vi.fn() };
  const tracer = createTracer();
  const jolt = vi.spyOn(tracer, 'jolt');
  const foe = player({ id: 2, x: 0, z: 0, yaw: 0 });
  const at: Vec3 = [0.2, foe.y + 1.2, -0.45];
  const heard = struck();
  for (let k = 0; k < n; k++) {
    const burst: Burst = [at, power, undefined, [0, 0, 1]];
    const fx = { quake: vi.fn() };
    burstAll(WORLD, audio, tracer, fx, undefined, [burst], () => 1, k * gap, heard, [foe]);
  }
  return { jolt, thuds: audio.play.mock.calls.filter(c => c[0] === SOUND.IMPACT_SOFT).length };
};

describe('a ball that bursts on a body', () => {
  it('jolts him, the pistol’s in full and the laser rifle’s lighter (the user, 2026-12-12)', () => {
    const [pistol, rifle] = [shot(1), shot(0)].map(s => s.jolt.mock.calls[0]);
    expect([pistol[0], rifle[0]]).toEqual([2, 2]);
    expect(pistol[1][0]).toBeCloseTo(1);
    expect(rifle[1][0]).toBeCloseTo(ROUND.jolt);
    expect(rifle[1][1]).toBeCloseTo(pistol[1][1]);
  });

  it('keeps the thuds of a rifle’s rounds apart, not their jolts', () => {
    const { jolt, thuds } = shot(0, 10);
    expect(jolt).toHaveBeenCalledTimes(10);
    expect(thuds).toBe(5);
  });
});
