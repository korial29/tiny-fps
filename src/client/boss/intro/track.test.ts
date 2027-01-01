// The Jarl's cinematic's camera (data.ts SHOTS) in his den: clear of its solids, of his guards and of him, slow and without
// a jerk inside a shot, his order and the way to red in its last.
import { describe, expect, it } from 'vitest';
import { GUARDS_AT, JARL_AT, PYRE, RED_AT, TOTEMS } from '../../../shared/den/data';
import { DEN } from '../../../shared/den/level';
import { build, ray } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { BEATS } from './beats';
import { LASTS, SHOTS } from './data';
import { viewAt } from './intro';

const DT = 1 / 60;
const views = Array.from({ length: LASTS / DT }, (_, i) => ({ t: i * DT, ...viewAt(i * DT) }));
const flat = (a: Vec3, [x, z]: readonly [number, number]) => Math.hypot(a[0] - x, a[2] - z);
const less = (a: Vec3, b: Vec3) => a.map((v, i) => v - b[i]) as Vec3;
const long = (v: Vec3) => Math.hypot(...v);

describe('the camera of the Jarl’s cinematic', () => {
  it('is three shots at most, each from the cut on', () => {
    expect(SHOTS.length).toBeLessThanOrEqual(3);
    expect(SHOTS.map(keys => keys[0][0])).toEqual([0, ...BEATS.cuts]);
    expect(SHOTS.at(-1)!.at(-1)![0]).toBe(LASTS);
  });

  it('is never in a solid, a totem, the fire, a guard or him', () => {
    const w = build(DEN);
    const ways: Vec3[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ways.push([Math.cos(a), 0, Math.sin(a)]);
    }
    ways.push([0, 1, 0], [0, -1, 0]);
    for (const { at } of views) {
      for (const way of ways) {
        expect(ray(w, at, way, 0.5)).toBe(0.5);
      }
      for (const g of GUARDS_AT) {
        expect(flat(at, g)).toBeGreaterThan(1.2);
      }
      for (const [x, z, r] of TOTEMS) {
        expect(flat(at, [x, z])).toBeGreaterThan(r + 0.5);
      }
      expect(flat(at, [PYRE.x, PYRE.z])).toBeGreaterThan(PYRE.r + 1);
      expect(flat(at, JARL_AT)).toBeGreaterThan(2);
      // Nothing of the den between it and his chest.
      const to = less([JARL_AT[0], 3, JARL_AT[1]], at);
      const d = long(to);
      expect(ray(w, at, to.map(v => v / d) as Vec3, d)).toBeCloseTo(d, 6);
    }
  });

  it('goes slowly and without a jerk inside a shot', () => {
    const shot = (t: number) => BEATS.cuts.filter(c => c <= t).length;
    for (let i = 2; i < views.length; i++) {
      const [a, b, c] = views.slice(i - 2, i + 1);
      if (shot(a.t) !== shot(c.t)) {
        continue;
      }
      const [v0, v1] = [less(b.at, a.at), less(c.at, b.at)];
      expect(long(v1) / DT).toBeLessThan(1.6);
      // Metres a second, a second.
      expect(long(less(v1, v0)) / DT / DT).toBeLessThan(3);
      expect(Math.abs(c.yaw - b.yaw) / DT).toBeLessThan(0.35);
      expect(Math.abs(c.pitch - b.pitch) / DT).toBeLessThan(0.35);
    }
  });

  it('has him, a guard either side and red in the picture of the order', () => {
    for (const { at, yaw } of views.filter(v => v.t > BEATS.throws)) {
      const off = ([x, z]: readonly [number, number]) => {
        const a = Math.atan2(at[0] - x, at[2] - z) - yaw;
        return Math.atan2(Math.sin(a), Math.cos(a));
      };
      expect(Math.abs(off(RED_AT[0]))).toBeLessThan(0.3);
      expect(Math.abs(off(JARL_AT))).toBeLessThan(0.5);
      expect(Math.abs(off(GUARDS_AT[1]))).toBeLessThan(0.6);
    }
  });
});
