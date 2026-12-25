// The shapes round the Jarl against the rules they tell (shared/boss/jarl/data.ts): the mark's disc is
// where his landing hurts, his howl's rings end at its reach; and what the busiest frame costs.
import { describe, expect, it } from 'vitest';
import { HOWL, LEAP_R } from '../../../shared/boss/jarl/data';
import { SHOCK_R } from '../../../shared/boss/acts';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { Verts } from '../../verts';
import { WAVE } from '../storm/data';
import { drawWave } from '../storm/wave';
import type { Look } from '../storm/wave';
import { DUST, HOWLING, HOWLS, LANDING, LANDING_PAST, LANE, RISING, SIDES } from './data';
import { drawLane } from './lane';
import { DUST_POINTS, MARK_POINTS, drawDust, drawMark } from './mark';
import { createPatch } from './patch';

const EYE: Vec3 = [61, 2.95, 46];
const [X, Z] = [61, 36];
const patch = (sides: number, r: number) => {
  const p = createPatch(sides);
  p.lay(X, Z, r);
  return p;
};
const drawn = (f: (out: Verts) => void) => {
  const out = new Verts();
  f(out);
  const v = out.slice(0, out.length);
  expect(v.every(Number.isFinite)).toBe(true);
  expect(v.length % (3 * STRIDE)).toBe(0);
  return Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
};
const widest = (v: number[][]) => Math.max(...v.map(p => Math.hypot(p[0] - X, p[2] - Z)));

describe('what is drawn round the Jarl', () => {
  it.each([0, 0.5, 1])('marks where he lands with a disc of the radius that hurts, at %f', k => {
    const v = drawn(out => drawMark(out, patch(SIDES, LEAP_R), k, 1 - k, EYE));
    expect(v).toHaveLength(MARK_POINTS);
    expect(widest(v.slice(0, SIDES * 12))).toBeCloseTo(LEAP_R, 5);
    // The fill, over the dark: from nothing to the rim.
    expect(widest(v.slice(SIDES * 12, SIDES * 30)) / LEAP_R).toBeCloseTo(k, 0);
  });

  it('sends his howl out to its reach, and his rise as far as the shock', () => {
    const [heard, risen] = [patch(WAVE.sides, HOWL.r), patch(WAVE.sides, SHOCK_R)];
    const at = (p: typeof heard, look: Look, far: number) =>
      widest(drawn(out => drawWave(out, X, p.y, Z, look.out, look, far, p.up)));
    expect(at(heard, HOWLING, HOWL.r)).toBeCloseTo(HOWL.r, 5);
    expect(at(risen, RISING, SHOCK_R)).toBeCloseTo(SHOCK_R, 5);
  });

  it('throws up sand that is all gone in a second', () => {
    const p = patch(WAVE.sides, LEAP_R);
    expect(drawn(out => drawDust(out, p, 0.2))).toHaveLength(DUST_POINTS);
    expect(drawn(out => drawDust(out, p, DUST.life))).toEqual([]);
  });

  it('lays the throw’s line on the sand as it lies, dashes that fade at its end', () => {
    const v = drawn(out => drawLane(out, X, 28, 0, 1, LANE.from, 20, LANE.rgb, EYE));
    expect(v.length).toBeGreaterThan(0);
    expect(Math.max(...v.map(p => p[2]))).toBeLessThanOrEqual(48.01);
    expect(Math.max(...v.map(p => Math.abs(p[0] - X)))).toBeLessThan(0.5);
  });

  it('costs under 8 000 vertices as he lands, the most of any moment', () => {
    const p = patch(WAVE.sides, LEAP_R + LANDING_PAST);
    const lands = drawn(out => {
      drawWave(out, X, p.y, Z, 0.1, LANDING, LEAP_R, p.up);
      drawDust(out, p, 0.1);
    });
    const howls = drawn(out => {
      for (let k = 0; k < HOWLS.n; k++) {
        drawWave(out, X, p.y, Z, 0.3, HOWLING, HOWL.r, p.up);
      }
    });
    expect(lands.length).toBeLessThan(8000);
    expect(howls.length).toBeLessThan(8000);
  });
});
