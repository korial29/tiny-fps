// The storm's shapes against the rules they tell (shared/boss/acts.ts): a mark's disc is the damage's
// radius, the bolt lands on it, the shock wave ends at the shock's reach; and what a full storm costs.
import { describe, expect, it } from 'vitest';
import { BOLT_R, SHOCK_R } from '../../../shared/boss/acts';
import { STRIKES_MAX } from '../../../shared/protocol/boss';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { Verts } from '../../verts';
import { drawFall, linesOf } from './bolt';
import { BOLT, SCORCH, SIDES, TONGUES, WAVE } from './data';
import { MARK_POINTS, drawMark } from './mark';
import { drawWave, reach } from './wave';

const EYE: Vec3 = [0, 1.7, 20];
const [X, Z] = [3, -5];
const drawn = (f: (out: Verts) => void) => {
  const out = new Verts();
  f(out);
  const v = out.slice(0, out.length);
  expect(v.every(Number.isFinite)).toBe(true);
  expect(v.length % (3 * STRIDE)).toBe(0);
  return Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 9));
};
const off = (p: number[]) => Math.hypot(p[0] - X, p[2] - Z);

describe('the drawn storm', () => {
  it.each([0, 0.5, 1])(
    'marks the floor with a disc of the radius that hurts, %f of its time run',
    k => {
      const v = drawn(out => drawMark(out, X, 0, Z, k, EYE, 1));
      expect(v).toHaveLength(MARK_POINTS);
      const flat = v.slice(0, SIDES * 18);
      expect(Math.max(...flat.map(off))).toBeCloseTo(BOLT_R, 6);
      // The fill, over the disc: from nothing to the rim.
      const fill = v.slice(SIDES * 3, SIDES * 12);
      expect(Math.max(...fill.map(off)) / BOLT_R).toBeCloseTo(k, 0);
    },
  );

  it('strikes the middle of its mark, for a quarter of a second, and leaves nothing for good', () => {
    const f = { x: X, y: 0, z: Z, at: 0, n: 4, ox: 0, oz: -3 };
    const foot = linesOf(f)[0].at(-1)!;
    expect(off(foot)).toBe(0);
    const high = (t: number) =>
      Math.max(0, ...drawn(out => drawFall(out, f, EYE, t)).map(p => p[1]));
    expect(high(0.01)).toBeGreaterThan(BOLT.high - 1);
    expect(high(BOLT.life + 0.01)).toBeLessThan(3);
    expect(drawn(out => drawFall(out, f, EYE, SCORCH.life))).toEqual([]);
  });

  it('sends the shock wave out to the reach of the shock', () => {
    expect(reach(0)).toBe(0);
    expect(reach(WAVE.out)).toBe(SHOCK_R);
    const v = drawn(out => drawWave(out, X, 0, Z, WAVE.out));
    expect(Math.max(...v.map(off))).toBeCloseTo(SHOCK_R, 6);
  });

  it('costs under 8 000 vertices for the most bolts a snapshot tells, and 9 000 as they fall', () => {
    const marks = drawn(out => {
      for (let k = 0; k < STRIKES_MAX; k++) {
        drawMark(out, k, 0, Z, 0.5, EYE, 1);
      }
    });
    expect(marks).toHaveLength(STRIKES_MAX * (SIDES * 18 + TONGUES.n * 18));
    expect(marks.length).toBeLessThan(8000);
    const falls = drawn(out => {
      for (let n = 0; n < STRIKES_MAX; n++) {
        drawFall(out, { x: n, y: 0, z: Z, at: 0, n, ox: 0, oz: 0 }, EYE, 0.05);
      }
    });
    expect(falls.length).toBeLessThan(9000);
  });
});
