import { describe, expect, it } from 'vitest';
import { button, grip } from '../gun/reload';
import { BASE, TIP } from './constants';
import { arcs, axes, ends, fingers, held, sword } from './sword';
import { katana } from './blade';
import { dot } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import { verts, mean, away, Q } from './testing';

describe('the crackle', () => {
  const at: Vec3 = [1, 2, 3];
  const ax: Vec3[] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, -1],
  ];
  const drawn = (t: number, lod = 1) => {
    const out: number[] = [];
    arcs(out, at, ax, t, lod);
    return verts(out);
  };

  it('is cyan light, unlit, above 1, in a handful of thin zigzags along the blade', () => {
    let most = 0;
    for (let t = 0; t < 2; t += 0.07) {
      const v = drawn(t);
      expect(v.length % 3).toBe(0);
      expect(v.length).toBeLessThanOrEqual(4 * 4 * 12);
      most = Math.max(most, v.length);
      for (const x of v) {
        expect(x.layer).toBe(-2);
        expect(x.c[1]).toBeGreaterThan(1);
        // Along the blade: in front of the grip, within 5 cm of its line (z is forward here).
        expect(-(x.p[2] - at[2])).toBeGreaterThan(0.05);
        expect(-(x.p[2] - at[2])).toBeLessThan(TIP);
        expect(Math.hypot(x.p[0] - at[0], x.p[1] - at[1])).toBeLessThan(0.06);
      }
    }
    expect(most).toBeGreaterThan(48);
    expect(drawn(0.4, 0).length).toBeLessThan(drawn(0.4, 1).length + 1);
  });

  it('flickers with the clock and repeats for the same one', () => {
    expect(drawn(0.5)).toEqual(drawn(0.5));
    // Within a 70 ms step it holds still; across steps it is another shape.
    expect(drawn(0.5)).toEqual(drawn(0.52));
    const shapes = new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(drawn(i * 0.075))));
    expect(shapes.size).toBeGreaterThan(10);
  });

  it('is part of the sword when it is given a clock, and not when it is not', () => {
    const [still, live] = [0, 1].map(i => {
      const out: number[] = [];
      sword(out, at, ax, 1, i ? 0.4 : undefined);
      return out.length;
    });
    expect(live).toBeGreaterThan(still);
    // The katana and its button.
    const knob: number[] = [];
    button(knob, 1, 0, 1, [1, 1, 1]);
    expect(still).toBe(katana(1).length + knob.length);
  });
});

describe('the sword in a hand', () => {
  const pos: Vec3 = [0.3, 1.2, -0.5];

  it('has the grip in the hand, the back of the hand to its right', () => {
    const [r, u, f] = axes(Q);
    expect(away(r, turn(Q, [1, 0, 0]))).toBeLessThan(1e-9);
    for (const a of [r, u, f]) {
      expect(Math.hypot(...a)).toBeCloseTo(1);
    }
    expect(dot(r, u)).toBeCloseTo(0);
    expect(dot(u, f)).toBeCloseTo(0);
    // Right handed, as place() wants: up is right cross forward.
    const x = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    expect(away(x as Vec3, u)).toBeLessThan(1e-9);
    // The handle where the right hand puts the grip: the vertices of the handle near the origin are centred on it.
    const out: number[] = [];
    held(out, pos, Q, 1);
    const handle = verts(out).filter(v => {
      const d = [0, 1, 2].map(k => v.p[k] - grip(pos, Q)[k]);
      const along = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      return Math.abs(along) < 0.03 && v.layer == -1;
    });
    expect(handle.length).toBeGreaterThan(20);
    const c = [0, 1, 2].map(k => mean(handle.map(v => v.p[k]))) as Vec3;
    expect(away(c, grip(pos, Q))).toBeLessThan(0.006);
    // The fingers point where the sword's inverse says.
    expect(away(fingers(axes(Q)), turn(Q, [0, -1, 0]))).toBeLessThan(1e-9);
  });

  it('puts the blade in front of the hand: the root and the point on its forward axis', () => {
    const [base, tip] = ends(pos, Q);
    const [, u, f] = axes(Q);
    const at = grip(pos, Q);
    expect(away(base, at.map((v, i) => v + f[i] * BASE) as Vec3)).toBeLessThan(1e-9);
    const d = tip.map((v, i) => v - at[i]);
    expect(Math.hypot(...d)).toBeGreaterThan(TIP - 0.02);
    expect(Math.hypot(...d)).toBeLessThan(TIP + 0.01);
    // It is the model's point: the model's last vertex, carried to the world.
    const out: number[] = [];
    held(out, pos, Q, 1);
    const far = verts(out).reduce((m, v) => (away(v.p, at) > away(m.p, at) ? v : m));
    expect(away(far.p, tip)).toBeLessThan(0.003);
    // The bend takes the point a little toward the spine, above the line of the blade.
    expect(dot(d as Vec3, u)).toBeGreaterThan(0);
  });

  it('scales about the grip', () => {
    const [a, b] = [1, 0.5].map(k => {
      const out: number[] = [];
      held(out, pos, Q, 1, undefined, k);
      return verts(out);
    });
    const at = grip(pos, Q);
    expect(away(b[100].p, at)).toBeCloseTo(away(a[100].p, at) / 2, 6);
  });
});
