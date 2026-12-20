import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../nav';
import { asides, STUCK, Unstick } from './unstick';

const goal: Vec3 = [0, 0, -50];
/** A step with the way straight to the goal: `left` as the crow flies. */
const go = (u: Unstick, at: Vec3, t: number, busy = false, to: Vec3 = goal) =>
  u.step(at, Math.hypot(to[0] - at[0], to[2] - at[2]), to, t, busy);

describe('Unstick', () => {
  it('replans after STUCK ticks without a metre of progress, then detours on the second', () => {
    const u = new Unstick();
    expect(go(u, [0, 0, 0], 0, false)).toBe('new');
    let t = 1;
    for (; t < STUCK; t++) {
      expect(go(u, [0, 0, -0.5], t, false)).toBe('go');
    }
    expect(go(u, [0, 0, -0.5], STUCK + 1, false)).toBe('replan');
    expect(go(u, [0, 0, -0.5], 2 * STUCK + 2, false)).toBe('detour');
  });

  it('counts afresh on progress, while it fights and once it is there', () => {
    const u = new Unstick();
    go(u, [0, 0, 0], 0, false);
    go(u, [0, 0, -0.2], STUCK + 1, false);
    // Two metres on: progress, the count of fails starts again.
    expect(go(u, [0, 0, -2.2], STUCK + 2, false)).toBe('go');
    expect(u.fails).toBe(0);
    expect(go(u, [0, 0, -2.2], 2 * STUCK + 3, false)).toBe('replan');
    expect(go(u, [0, 0, -2.2], 3 * STUCK + 4, true)).toBe('go');
    expect(go(u, [0, 0, -48], 5 * STUCK, false)).toBe('go');
    expect(go(u, [0, 0, -48], 7 * STUCK, false)).toBe('go');
  });

  it('walks a detour till it is reached, then replans; a new goal starts afresh', () => {
    const u = new Unstick();
    go(u, [0, 0, 0], 0, false);
    u.aside([5, 0, 0], 10);
    expect(go(u, [2, 0, 0], 20, false)).toBe('go');
    expect(go(u, [4.5, 0, 0], 30, false)).toBe('replan');
    expect(u.detour).toBeUndefined();
    expect(go(u, [4.5, 0, 0], 31, false, [40, 0, 0])).toBe('new');
  });
});

describe('asides', () => {
  it('lies square to the way, the nearest first, the given side first', () => {
    const a = asides([0, 0, 0], goal, 1);
    expect(a[0][0]).toBeCloseTo(5);
    expect(a[1][0]).toBeCloseTo(-5);
    expect(a[0][2]).toBeCloseTo(0);
    expect(a.map(v => Math.abs(v[0]))).toEqual([5, 5, 4, 4, 6, 6]);
  });
});

describe('Unstick on a way that leads off first', () => {
  it('counts the way left, not the distance to the goal', () => {
    const u = new Unstick();
    u.step([0, 0, 0], 60, goal, 0, false);
    // Walking away from the goal down its way: farther as the crow flies, nearer along the way.
    for (let t = 1; t < 3 * STUCK; t++) {
      expect(u.step([0, 0, t / 20], 60 - t / 20, goal, t, false)).not.toBe('replan');
    }
  });
});
