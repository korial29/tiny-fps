// A ramp of an open map drawn along its climb (plan.ts climbOf()): its flanks, its guards, whatever a
// setting builds them of.
import type { Vec3 } from '../mesh';
import { tone } from '../seraph/mesh';
import { quad } from './kit';
import { heightAt } from './plan';
import type { Climb } from './plan';

/** A block along the climb `c`, s0 to s1, across t0 to t1, from `down` to `up` over the slope (or its foot flat at `low`). */
export const slope = (
  o: number[],
  c: Climb,
  [s0, s1]: number[],
  [t0, t1]: number[],
  [down, up]: number[],
  rgb: number[],
  layer: number,
  low?: number,
) => {
  const v = (s: number, t: number, d: number, foot = false): Vec3 => {
    const y = foot && low !== undefined ? low : heightAt(c, s) + d;
    return c.a === 0 ? [s, y, t] : [t, y, s];
  };
  quad(o, [v(s0, t0, up), v(s1, t0, up), v(s1, t1, up), v(s0, t1, up)], lean(c), rgb, layer);
  for (const [t, m] of [
    [t0, -1],
    [t1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [0, 0, m] : [m, 0, 0];
    const p = [v(s0, t, up), v(s1, t, up), v(s1, t, down, true), v(s0, t, down, true)];
    quad(o, p, out, tone(rgb, 0.92), layer);
  }
  for (const [s, m] of [
    [s0, -1],
    [s1, 1],
  ]) {
    const out: Vec3 = c.a === 0 ? [m, 0, 0] : [0, 0, m];
    const p = [v(s, t0, up), v(s, t1, up), v(s, t1, down, true), v(s, t0, down, true)];
    quad(o, p, out, tone(rgb, 0.92), layer);
  }
};
/** The slope's normal. */
export const lean = (c: Climb): Vec3 => {
  const k = (c.y1 - c.y0) / (c.s1 - c.s0);
  const l = Math.hypot(1, k);
  return c.a === 0 ? [-k / l, 1 / l, 0] : [0, 1 / l, -k / l];
};
