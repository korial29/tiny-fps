import { describe, expect, it } from 'vitest';
import { basis } from '../../mesh';
import { MARGIN, PITCH_COS } from './data';
import { createTurn, remainder, shown, snapLook } from './turn';

/** Where the direction (yaw, pitch) falls in the view of (dy, dp), in pixels of `step`, by projecting it. */
const projected = (yaw: number, pitch: number, dy: number, dp: number, step: number) => {
  const f = basis(yaw, pitch)[2];
  const [r, u, g] = basis(dy, dp);
  const d = (a: number[]) => a[0] * f[0] + a[1] * f[1] + a[2] * f[2];
  return [d(r) / d(g) / step, d(u) / d(g) / step];
};

describe('snapLook', () => {
  const step = 0.01;

  it('rounds the pitch, and the yaw at a level look, to whole steps', () => {
    expect(snapLook(0.034, 0, step).map(v => +v.toFixed(12))).toEqual([0.03, 0]);
    const [y, p] = snapLook(-0.036, -0.014, step);
    expect([y * Math.cos(p), p].map(v => +v.toFixed(12))).toEqual([-0.04, -0.01]);
  });

  it('keeps a look already on the grid, and lands every look within half a step', () => {
    for (let i = 0; i < 200; i++) {
      const [yaw, pitch] = [Math.sin(i) * 3, Math.cos(i * 1.7) * 0.8];
      const [y, p] = snapLook(yaw, pitch, step);
      expect(snapLook(y, p, step)).toEqual([y, p]);
      expect(Math.abs(p - pitch)).toBeLessThanOrEqual(step / 2 + 1e-12);
      expect(Math.abs(y - yaw)).toBeLessThanOrEqual(
        step / 2 / Math.max(Math.cos(p), PITCH_COS) + 1e-12,
      );
    }
  });

  it('widens the yaw step looking up or down, so a step still moves the centre one pixel', () => {
    const [, p] = snapLook(0, 0.5, step);
    const [a] = snapLook(0.004 / Math.cos(p), 0.5, step);
    const [b] = snapLook(0.006 / Math.cos(p), 0.5, step);
    expect(b - a).toBeCloseTo(step / Math.cos(p), 12);
    expect(Math.abs(projected(a, p, b, p, step)[0])).toBeCloseTo(1, 3);
  });
});

describe('remainder', () => {
  const step = 0.006;

  it('is nothing on the grid, and the projected true centre off it', () => {
    for (const v of remainder(0.2, 0.1, 0.2, 0.1, 0, step)) {
      expect(v).toBeCloseTo(0, 9);
    }
    for (const [yaw, pitch] of [
      [0.0021, 0],
      [1.3, -0.4],
      [-2.2, 0.3],
    ]) {
      const [y, p] = snapLook(yaw, pitch, step);
      const [x, up] = remainder(yaw, pitch, y, p, 0, step);
      const [ex, eu] = projected(yaw, pitch, y, p, step);
      expect(x).toBeCloseTo(ex, 9);
      expect(up).toBeCloseTo(eu, 9);
      expect(Math.hypot(x, up)).toBeLessThan(0.75);
    }
  });

  it('follows the conventions: a look further left falls left, one higher falls up', () => {
    // Yaw grows to the left (yaw 0 faces -z, forward is -sin yaw on x).
    expect(remainder(0.002, 0, 0, 0, 0, step)[0]).toBeLessThan(0);
    expect(remainder(0, 0.002, 0, 0, 0, step)[1]).toBeGreaterThan(0);
  });
});

describe('createTurn', () => {
  it('snaps to a pixel of the visible rows, widens the lens to the margins and keeps the rest', () => {
    const t = createTurn();
    const tan = Math.tan((35 * Math.PI) / 180);
    const h = 100 + 2 * MARGIN;
    const step = (2 * tan) / 100;
    const [y, p, wide] = t.lens(0.3 * step, -0.2 * step, 0, tan, h);
    expect([y, p].map(v => Math.abs(v))).toEqual([0, 0]);
    expect(wide).toBeCloseTo((tan * h) / 100, 12);
    expect(t.off[0]).toBeCloseTo(-0.3, 4);
    expect(t.off[1]).toBeCloseTo(-0.2, 4);
  });
});

describe('shown', () => {
  it('puts the margins past the canvas, and shifts by whole device pixels at a fixed size', () => {
    expect(shown(162, 102, 640, 400, [0, 0])).toEqual([-4, -4, 644, 404]);
    expect(shown(162, 102, 640, 400, [-0.3, 0.2])).toEqual([-3, -5, 645, 403]);
    const sizes = [-0.5, -0.12, 0.37, 0.5].map(o => {
      const [x0, y0, x1, y1] = shown(402, 227, 800, 450, [o, o]);
      return [x1 - x0, y1 - y0];
    });
    expect(new Set(sizes.map(String)).size).toBe(1);
  });
});

describe('the comic look (Turn.smooth)', () => {
  it('draws the true look, shifts nothing, and pans by the turn as the world moves on the screen', () => {
    const t = createTurn();
    t.smooth = true;
    const [tan, h] = [Math.tan(0.6), 200];
    const step = (2 * tan) / (h - 2 * MARGIN);
    expect(t.lens(0.3, 0.1, 0, tan, h).slice(0, 2)).toEqual([0.3, 0.1]);
    expect(t.off).toEqual([0, 0]);
    // A small turn, then the same look back: the pan is where the new centre fell in each last view.
    const before = [...t.pan];
    t.lens(0.3 - 5 * step, 0.1 + 3 * step, 0, tan, h);
    expect(t.pan[0] - before[0]).toBeCloseTo(5 * Math.cos(0.1), 1);
    expect(t.pan[1] - before[1]).toBeCloseTo(3, 1);
    t.lens(0.3, 0.1, 0, tan, h);
    // Back within a hundredth of a pixel: the tangent's pan is not quite the angle's.
    expect(t.pan[0]).toBeCloseTo(before[0], 1);
    expect(t.pan[1]).toBeCloseTo(before[1], 1);
    expect(t.off).toEqual([0, 0]);
  });

  it('ignores a cut of more than a screen, and snaps again once off', () => {
    const t = createTurn();
    t.smooth = true;
    t.lens(0, 0, 0, 0.5, 100);
    t.lens(2, 0, 0, 0.5, 100);
    expect(t.pan).toEqual([0, 0]);
    t.smooth = false;
    const step = 1 / 98;
    expect(t.lens(0.0123, 0, 0, 0.5, 100)[0]).toBeCloseTo(snapLook(0.0123, 0, step)[0], 12);
  });
});
