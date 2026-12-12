import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { LEHMER, lehmer } from '../../shared/maths/rng';
import { bolt, strandsOf } from './bolt';
import { OWN_STRANDS, STRANDS } from './constants';
import type { Zap } from './types';

const rng = () => {
  const next = lehmer(7);
  return () => (next() / LEHMER) * 2 - 1;
};
/** The vertices of the bolt `z` seen from `eye`. */
const drawn = (z: Zap, eye: Vec3) => {
  const out: number[] = [];
  bolt(out, z, eye, rng());
  return out;
};
const [a, b]: Vec3[] = [
  [0, 1.4, 0],
  [0, 1.2, -9],
];
const aside: Vec3 = [-6, 1.6, -4];

describe('the Tesla bolt', () => {
  it('braids more strands for others than in its own shooter’s view', () => {
    expect(strandsOf(false)).toBe(STRANDS);
    expect(strandsOf(true)).toBe(OWN_STRANDS);
    expect(STRANDS).toBeGreaterThan(OWN_STRANDS);
    expect(OWN_STRANDS).toBeGreaterThanOrEqual(2);
  });

  it('twists its strands round its axis, apart from it but not far', () => {
    const v = drawn({ a, b, age: 0.5 }, aside);
    let far = 0;
    for (let i = 0; i < v.length; i += STRIDE) {
      // Off the straight line along z at the bolt's height (x and the height across it).
      const t = Math.min(Math.max(-v[i + 2] / 9, 0), 1);
      const y = a[1] + (b[1] - a[1]) * t;
      far = Math.max(far, Math.hypot(v[i], v[i + 1] - y));
    }
    expect(far).toBeGreaterThan(0.1);
    expect(far).toBeLessThan(1.5);
  });

  it('adds a strike, a halo on the one it holds, and flashes thicker on its first frame', () => {
    const plain = drawn({ a, b, age: 0.5 }, aside).length;
    expect(
      drawn({ a, b, age: 0.5, strike: { t: 0.5, p: [0, 0, -4.5] } }, aside).length,
    ).toBeGreaterThan(plain);
    expect(drawn({ a, b, age: 0.5, on: 3 }, aside).length).toBeGreaterThan(plain);
    const width = (age: number) => {
      const v = drawn({ a, b, age }, aside);
      let x = 0;
      for (let i = 0; i < v.length; i += STRIDE) {
        x = Math.max(x, Math.abs(v[i]));
      }
      return x;
    };
    expect(width(0)).toBeGreaterThan(width(0.5));
  });

  it('draws no strike near its own shooter’s eye', () => {
    const eye: Vec3 = [0.1, 1.5, 0.3];
    const plain = drawn({ a, b, age: 0.5 }, eye).length;
    expect(drawn({ a, b, age: 0.5, strike: { t: 0.2, p: [-1, 0, -2] } }, eye).length).toBe(plain);
    expect(
      drawn({ a, b, age: 0.5, strike: { t: 0.7, p: [1, 0, -7] } }, eye).length,
    ).toBeGreaterThan(plain);
  });

  it('ends where it is told: on the foe it holds', () => {
    const v = drawn({ a, b, age: 0.5, on: 3 }, aside);
    let near = Infinity;
    for (let i = 0; i < v.length; i += STRIDE) {
      near = Math.min(near, Math.hypot(v[i] - b[0], v[i + 1] - b[1], v[i + 2] - b[2]));
    }
    expect(near).toBeLessThan(0.1);
  });

  it('keeps within its vertex budget, the own and the others’', () => {
    const own = drawn({ a, b, age: 0.5, on: 3 }, [0.1, 1.5, 0.3]).length / STRIDE;
    const other =
      drawn({ a, b, age: 0.5, on: 3, strike: { t: 0.5, p: [0, 0, -4.5] } }, aside).length / STRIDE;
    expect(own).toBeLessThan(800);
    expect(other).toBeLessThan(2000);
  });
});
