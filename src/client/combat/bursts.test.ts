import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { createTracer } from '../beams';
import type { Vec3 } from '../mesh';
import type { Burst } from './balls';
import { burstAll } from './bursts';
import { struck } from './impact';
import { ROUND } from './pistol';
import { WORLD, player } from './testing';
import { BOLT, CHARGE_MAX, HARPOON, NADE } from '../../shared/constants/guns';
import { FLAK_PELLET } from '../../shared/flak/constants';
import { ROCKET } from '../../shared/rocket/constants';
import { ray } from '../../shared/world';
import { STRUCK } from '../marks/types';
import { landed } from './flak';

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

describe('the marks a burst leaves on the world (the user, 2026-12-28)', () => {
  const foe = player({ id: 2, x: 0, z: 0, yaw: 0 });
  const down: Vec3 = [0, -1, 0];
  const from: Vec3 = [foe.x + 3, foe.y + 1, foe.z];
  const floor: Vec3 = [from[0], from[1] - ray(WORLD, from, down, 50), from[2]];
  const told = (power: number, at = floor, way: Vec3 = down) => {
    const tracer = createTracer();
    const marks = { hit: vi.fn(), boom: vi.fn(), update: vi.fn() };
    tracer.marks = marks;
    const audio = { play: vi.fn() };
    const burst: Burst = [at, power, undefined, way];
    const rest = landed(WORLD, tracer, audio, [], [burst], 0, { ping: -1e9, n: 0 }, struck());
    const fx = { quake: vi.fn() };
    burstAll(WORLD, audio, tracer, fx, undefined, rest, () => 1, 0, struck(), [foe]);
    tracer.update(0.5);
    expect(marks.update).toHaveBeenCalledWith(0.5);
    return marks;
  };

  it('tells each weapon by its kind, a charged ball wider', () => {
    for (const [power, by] of [
      [0, STRUCK.LASER],
      [1, STRUCK.PLASMA],
      [BOLT, STRUCK.LASER],
      [HARPOON, STRUCK.STEEL],
      [FLAK_PELLET, STRUCK.PELLET],
    ]) {
      const { hit, boom } = told(power);
      expect(hit).toHaveBeenCalledTimes(1);
      expect(hit.mock.calls[0][0]).toBe(by);
      expect(boom).not.toHaveBeenCalled();
    }
    expect(told(CHARGE_MAX).hit.mock.calls[0][3]).toBeGreaterThan(told(1).hit.mock.calls[0][3]);
  });

  it('tells an explosion as one, and nothing of a ball that struck a body', () => {
    for (const power of [NADE, ROCKET]) {
      const { hit, boom } = told(power);
      expect(boom).toHaveBeenCalledTimes(1);
      expect(hit).not.toHaveBeenCalled();
    }
    const at: Vec3 = [0.2, foe.y + 1.2, -0.45];
    for (const power of [0, 1, HARPOON]) {
      expect(told(power, at, [0, 0, 1]).hit).not.toHaveBeenCalled();
    }
  });
});
