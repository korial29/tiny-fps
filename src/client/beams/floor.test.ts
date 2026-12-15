import { afterEach, describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { strand } from '../tesla/strand';
import { ZAP } from './constants';
import { FLOOR, HALO_FLOOR, SPARK_RING, hued } from './floor';
import { disc, far, ribbon } from './geometry';

/** The points of what was drawn. */
const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 3));
const span = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the least width of what glows', () => {
  afterEach(() => {
    FLOOR.k = 0;
  });
  const eye: Vec3 = [0, 0, 0];
  // A bolt 40 m ahead, across the view: its core 9 mm a side, far under a pixel there.
  const [a, b]: Vec3[] = [
    [-1, 0, -40],
    [1, 0, -40],
  ];

  it('leaves a ribbon and a disc as they were off the pixel mode', () => {
    const v: number[] = [];
    ribbon(v, a, b, 0.009, [1, 1, 1], eye, 0);
    const [p, q] = points(v);
    expect(span(p, q)).toBeCloseTo(2 * 0.009 * far(eye, a, 1), 12);
    const d: number[] = [];
    disc(d, a, 0.02, [1, 1, 1], eye);
    expect(span(points(d)[0], points(d)[1])).toBeCloseTo(0.02 * far(eye, a, 0.1), 12);
  });

  it('draws a thin ribbon and its tapered end one pixel wide in the pixel mode, a disc one and a half', () => {
    // One pixel 4 cm wide a metre off: 1.6 m at 40 m.
    FLOOR.k = 0.02;
    const v: number[] = [];
    ribbon(v, a, b, 0.009, [1, 1, 1], eye, 0, 0);
    const [p, q, r] = points(v);
    expect(span(p, q)).toBeCloseTo(2 * 0.02 * Math.hypot(...a), 9);
    expect(span(q, r) > 1.99 && span(r, points(v)[5]) > 1.5).toBe(true);
    const d: number[] = [];
    disc(d, a, 0.02, [1, 1, 1], eye);
    expect(span(points(d)[0], points(d)[1])).toBeCloseTo(1.5 * 0.02 * Math.hypot(...a), 9);
    // A wide one keeps its own width.
    const w: number[] = [];
    ribbon(w, a, b, 1, [1, 1, 1], eye, 0);
    expect(span(points(w)[0], points(w)[1])).toBeCloseTo(2 * far(eye, a, 1), 9);
  });

  it("keeps a lightning's halo HALO_FLOOR pixels wide round its one-pixel core in the pixel mode", () => {
    FLOOR.k = 0.02;
    const v: number[] = [];
    // The Tesla bolt's halo and core.
    const layers = ZAP;
    strand(v, [a, b], layers, () => 1, eye, 1);
    // Six points a ribbon: the halo's, then the core's.
    const [halo, core] = [0, 6].map(i => span(points(v)[i], points(v)[i + 1]));
    expect(halo).toBeCloseTo(HALO_FLOOR * 2 * 0.02 * Math.hypot(...a), 6);
    expect(core).toBeCloseTo(2 * 0.02 * Math.hypot(...a), 6);
    // Off the pixel mode the halo keeps its own width.
    FLOOR.k = 0;
    const o: number[] = [];
    strand(o, [a, b], layers, () => 1, eye, 1);
    expect(span(points(o)[0], points(o)[1])).toBeCloseTo(2 * ZAP[0][0] * far(eye, a, 1), 9);
  });

  it('rings a spark in its pure hue, SPARK_RING pixels across, in the pixel mode', () => {
    // The plasma's spark, white once clamped, rings blue; an ember orange.
    const blue = hued([1.8, 2.5, 3]);
    expect(blue[2]).toBe(1);
    expect(blue[0] < 0.2 && blue[1] < 0.7).toBe(true);
    const [r, g, b] = hued([3.6, 1.4, 0.2]);
    expect([r, b < 0.05, g < 0.4]).toEqual([1, true, true]);
    // A grey stays itself, at 1.
    expect(hued([1, 1, 1])).toEqual([1, 1, 1]);
    FLOOR.k = 0.02;
    const d: number[] = [];
    disc(d, a, 0, blue, eye, 0, 6, 1, SPARK_RING);
    expect(span(points(d)[0], points(d)[1])).toBeCloseTo(SPARK_RING * 0.02 * Math.hypot(...a), 9);
  });
});
