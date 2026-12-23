// The mounted gun's kick (assault/shake.ts): there while the heat rises, small, uneven, gone soon after.
import { describe, expect, it } from 'vitest';
import { createShake } from './shake';
import { SHAKE } from './data';
import { muzzles } from './muzzle';
import type { Vec3 } from '../mesh';

const DT = 1 / 120;

/** `n` frames at 120 Hz, the heat rising every other one while `fire`; each frame's shake. */
const run = (
  shake: ReturnType<typeof createShake>,
  n: number,
  from: number,
  fire: boolean,
  zoom = 0,
) =>
  Array.from({ length: n }, (_, i) => {
    const heat = Math.max(0, from + (fire ? 1 : -1) * 3 * Math.floor(i / 2));
    return structuredClone(shake({ heat, hot: false }, DT, zoom));
  });

describe('the mounted gun’s kick', () => {
  it('jolts about 12 times a second while firing, within a slight range, then settles', () => {
    const shake = createShake();
    expect(run(shake, 20, 0, false).every(s => s.back === 0 && s.roll === 0)).toBe(true);
    const on = run(shake, 120, 0, true);
    const bolts = on.filter((s, i) => i && s.back > on[i - 1].back).length;
    expect(bolts).toBeGreaterThanOrEqual(11);
    expect(bolts).toBeLessThanOrEqual(13);
    for (const s of on) {
      expect(s.back).toBeLessThanOrEqual(SHAKE.back);
      expect(Math.abs(s.roll)).toBeLessThan(2 * SHAKE.roll);
      expect(Math.hypot(s.x, s.y)).toBeLessThan(0.015);
      expect(s.fov).toBeLessThan(1);
    }
    // One barrel then the other, never both on a bolt.
    const sides = on.flatMap((s, i) =>
      i ? [0, 1].filter(b => s.barrels[b] > on[i - 1].barrels[b]) : [],
    );
    expect(sides.length).toBeGreaterThanOrEqual(11);
    expect(sides.slice(1).every((b, i) => b !== sides[i])).toBe(true);
    const end = run(shake, 60, 180, false).at(-1)!;
    expect(end.back).toBeLessThan(0.001);
    expect(Math.abs(end.roll)).toBeLessThan(0.0002);
  });

  it('is softer zoomed and stops at once off the gun', () => {
    const peak = (zoom: number) =>
      Math.max(
        ...run(
          createShake(() => 0.9),
          120,
          0,
          true,
          zoom,
        ).map(s => s.roll),
      );
    expect(peak(1)).toBeCloseTo(peak(0) * SHAKE.zoomed, 6);
    const shake = createShake();
    run(shake, 30, 0, true);
    expect(shake(undefined, DT)).toMatchObject({
      shot: false,
      back: 0,
      x: 0,
      y: 0,
      roll: 0,
      fov: 0,
      barrels: [0, 0],
    });
  });
});

describe('the mounted gun’s muzzles', () => {
  it('flashes green at the barrel that fires, left and right in turn, where his bolts leave', () => {
    const shake = createShake();
    const flashes: { p: Vec3; green?: boolean }[] = [];
    const tracer = {
      guns: new Map<number, Vec3>(),
      flash: (p: Vec3, _o?: boolean, _h?: number, _g?: boolean, green?: boolean) =>
        void flashes.push({ p, green }),
    };
    // Facing -z from the origin.
    const seat: [number, number, number, number] = [0, 0, 0, 0];
    for (let i = 0; i < 60; i++) {
      const kick = shake({ heat: 3 * i, hot: false }, 1 / 60);
      muzzles(tracer, [{ seat, by: 5, yaw: 0, pitch: 0, kick }]);
      if (kick.shot) {
        expect(tracer.guns.get(5)).toEqual(flashes.at(-1)!.p);
      }
    }
    expect(flashes.length).toBeGreaterThanOrEqual(11);
    expect(flashes.every(f => f.green && f.p[2] < -1)).toBe(true);
    flashes.slice(1).forEach((f, i) => expect(f.p[0] * flashes[i].p[0]).toBeLessThan(0));
    // Off the gun, none is left.
    muzzles(tracer, []);
    expect(tracer.guns.size).toBe(0);
  });
});
