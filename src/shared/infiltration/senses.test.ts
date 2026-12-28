import { describe, expect, it } from 'vitest';
import { FORT, FORT_WORLD } from '../../../test/fort';
import { TICK_HZ } from '../constants/core';
import { spawn } from '../physics';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import type { World } from '../world';
import { drawOf } from './draw';
import { CROUCHED, GUARDS, NIGHT_REACH, SPRINTED } from './data';
import { fillOf, reachOf, sees } from './senses';
import { behind, takenAt } from './silent';

const world = build(FORT_WORLD);
const guard = (x: number, z: number, yaw = 0): PlayerState => ({
  ...spawn(1, world, 0, 1),
  x,
  y: 1,
  z,
  yaw,
});

describe('a guard by night', () => {
  it('sees who is ahead of him, in reach and in the clear, and nothing behind him', () => {
    // Yaw 0 looks along -z.
    const g = guard(-20, 0);
    expect(sees({ world }, g, [-20, 2.4, -10], 28, 1)).toBeCloseTo(10, 1);
    expect(sees({ world }, g, [-20, 2.4, 10], 28, 1)).toBeUndefined();
    expect(sees({ world }, g, [-20, 2.4, -29], 28, 1)).toBeUndefined();
    // Across the inner wall.
    expect(sees({ world }, guard(-5, 0, -Math.PI / 2), [5, 2.4, 0], 28, 1)).toBeUndefined();
  });

  it('casts no ray at who is out of reach or out of the cone', () => {
    const blind = new Proxy({} as World, {
      get: () => {
        throw new Error('a ray was cast');
      },
    });
    const g = guard(-20, 0);
    expect(sees({ world: blind }, g, [-20, 2.4, 10], 28, 1)).toBeUndefined();
    expect(sees({ world: blind }, g, [-20, 2.4, -29], 28, 1)).toBeUndefined();
    expect(() => sees({ world: blind }, g, [-20, 2.4, -10], 28, 1)).toThrow('a ray was cast');
  });

  it('sees a crouched player less far and a sprinting one farther', () => {
    const p = guard(0, 30);
    expect(reachOf(p, 6)).toBe(NIGHT_REACH);
    expect(reachOf({ ...p, mode: MODE.CROUCH }, 6)).toBe(NIGHT_REACH * CROUCHED);
    expect(reachOf({ ...p, vz: 9 }, 6)).toBe(NIGHT_REACH * SPRINTED);
    expect(reachOf({ ...p, vz: 6 }, 6)).toBe(NIGHT_REACH);
  });

  it('is sure in about a second half-way, less close by', () => {
    const secs = (d: number) => 1 / fillOf(d, NIGHT_REACH) / TICK_HZ;
    expect(secs(NIGHT_REACH / 2)).toBeCloseTo(1);
    expect(secs(2)).toBeLessThan(0.5);
    expect(secs(NIGHT_REACH)).toBeGreaterThan(1.5);
  });
});

describe('the silent kill', () => {
  it('takes a guard from behind at any health, and no other', () => {
    const [g, back, front] = [guard(0, 30), guard(0, 31.5), guard(0, 28.5)];
    expect(behind(back, g)).toBe(true);
    expect(behind(front, g)).toBe(false);
    const full = { ...g, hp: 10 };
    expect(takenAt(back, full, false, false)).toBeLessThan(4);
    expect(takenAt(front, full, false, false)).toBe(10);
    expect(takenAt(back, full, false, true)).toBe(10);
    // The officer takes damage as usual, whoever eats him.
    expect(takenAt(back, full, true, false)).toBeUndefined();
    expect(takenAt(back, { ...g, hp: 2 }, true, false)).toBe(2);
  });
});

describe('the draw', () => {
  it('gives the same post and rounds to a seed, all different, and others to another', () => {
    const a = drawOf(FORT, 3);
    expect(drawOf(FORT, 3)).toEqual(a);
    expect(a.rounds).toHaveLength(GUARDS);
    expect(new Set(a.rounds).size).toBe(GUARDS);
    const all = Array.from({ length: 20 }, (_, s) => s).map(s => drawOf(FORT, s));
    expect(new Set(all.map(d => d.post)).size).toBe(2);
    // The rounds that pass by a way in are walked whatever the seed.
    const last = { ...FORT.rounds.at(-1)!, always: true as const };
    const held = { ...FORT, rounds: [...FORT.rounds.slice(0, -1), last] };
    for (let s = 0; s < 20; s++) {
      expect(drawOf(held, s).rounds).toContain(last);
      expect(drawOf(held, s).rounds).toHaveLength(GUARDS);
    }
    expect(new Set(all.map(d => JSON.stringify(d.rounds))).size).toBeGreaterThan(3);
  });
});
