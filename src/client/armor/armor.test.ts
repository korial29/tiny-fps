import { describe, expect, it } from 'vitest';
import { BELLY, CHEST, GAP } from './regions/chest';
import { BICEPS, CAST } from './regions/arm';
import { REGIONS } from './regions/table';
import { armor } from './wear';
import { GLOSS, STRIDE } from '../mesh';
import { viewProj } from '../render';
import { JOINT as J, rest, solve } from '../rig';
import { body, skin } from '../skin/pose';
import { palette } from '../skin/head';
import { draw } from './armor.setup';

describe('the armour', () => {
  it('leaves out in the own view only triangles wholly off the screen, and keeps the rest as they are', () => {
    const s = body(2, 0);
    const worn = (view?: Float32Array) => {
      const out: number[] = [];
      skin(out, s, solve(rest([0, 0, 0], 0, 0)), palette([0.9, 0.2, 0.1]));
      const n = out.length;
      armor(out, 0, s, true, [0.9, 0.2, 0.1], false, undefined, false, view);
      const v = out.slice(n);
      return Array.from({ length: v.length / (3 * STRIDE) }, (_, i) =>
        v.slice(i * 3 * STRIDE, (i + 1) * 3 * STRIDE),
      );
    };
    const whole = worn();
    for (const pitch of [0.5, 0, -0.8, -1.5]) {
      const m = viewProj([0, 1.6, 0], 0, pitch, 16 / 9, 0, Math.tan((35 * Math.PI) / 180));
      const kept = new Set(worn(m).map(String));
      const row = (t: number[], j: number, k: number) =>
        m[k] * t[j] + m[k + 4] * t[j + 1] + m[k + 8] * t[j + 2] + m[k + 12];
      /** Whether the triangle's corners are all past one side of the view. */
      const off = (t: number[]) =>
        [
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [2, -1],
        ].some(([k, sign]) =>
          [0, STRIDE, 2 * STRIDE].every(j => sign * row(t, j, k) > row(t, j, 3)),
        );
      expect(whole.filter(t => !kept.has(String(t)) && !off(t))).toEqual([]);
      const all = new Set(whole.map(String));
      expect([...kept].every(t => all.has(t))).toBe(true);
      expect(kept.size).toBeLessThan(all.size);
    }
  });

  for (const lod of [0, 1, 3]) {
    it(`is whole triangles with unit normals, glossy plates on dark edges, at level ${lod}`, () => {
      const [, v] = draw(lod);
      expect(v.length).toBeGreaterThan(0);
      expect(v.length % (3 * STRIDE)).toBe(0);
      expect(v.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < v.length; i += STRIDE) {
        expect(Math.hypot(v[i + 3], v[i + 4], v[i + 5])).toBeCloseTo(1, 4);
        expect([-1, GLOSS]).toContain(v[i + 8]);
      }
    });
  }

  it("leaves the gap the user asked between the chest plate and the one belly plate, along the chest's dipped bottom", () => {
    const [, v] = draw(3);
    // The plates' white down the middle of the front, by height: none within the gap.
    const ys: number[] = [];
    for (let i = 0; i < v.length; i += STRIDE) {
      if (v[i + 8] == GLOSS && Math.abs(v[i]) < 0.02 && v[i + 2] < 0) {
        ys.push(v[i + 1]);
      }
    }
    const [chest, belly] = REGIONS;
    // The chest's bottom dips to the middle; the belly's top is GAP under it there.
    expect(chest.y[0]).toBe(CHEST.y);
    expect(CHEST.rise).toBeGreaterThan(0.02);
    expect(belly.high!(0, [])).toBeCloseTo(CHEST.y - GAP, 6);
    // The plates stand off the skin along its normals, which tilt a few millimetres.
    expect(ys.filter(y => y > CHEST.y - GAP + 0.004 && y < CHEST.y - 0.004)).toEqual([]);
    expect(ys.some(y => y > CHEST.y)).toBe(true);
    expect(ys.some(y => y < CHEST.y - GAP && y > belly.y[0])).toBe(true);
  });

  it("locks the belly's plate into the chest plate's like puzzle pieces (the user, 2026-11-14)", () => {
    const [chest, belly] = REGIONS;
    for (let a = 0; a <= BELLY.a; a += 2) {
      // Its top follows the chest's bottom GAP under at every angle.
      expect(belly.high!(a, [])).toBeCloseTo(chest.low!(a, []) - GAP, 6);
    }
    // The chest's tab hangs down the middle into a notch, under the belly's top beside it.
    expect(chest.low!(0, [])).toBeLessThan(belly.high!(CHEST.tab[1] + 4, []) - 0.015);
    expect(chest.low!(CHEST.tab[0] - 1, [])).toBeCloseTo(CHEST.y, 4);
    // And the belly reaches out under the chest plate's corners, not narrower than it.
    expect(BELLY.a).toBeGreaterThan(chest.a[1] - 6);
  });

  it('casts the forearm plate straight and flared, not over the muscles, the biceps thinner (the user, 2026-11-14)', () => {
    expect(BICEPS.off).toBeLessThan(0.005);
    expect(REGIONS.find(r => r.cast)?.high).toBeDefined();
    expect(CAST.x[1]).toBeGreaterThan(CAST.x[0]);
    for (const build of [0, 1]) {
      const [, v] = draw(3, build);
      // How far the plate stands from the forearm's line at each place along it, past the ridge's
      // start and short of the flare: it only grows toward the elbow, in a straight line, where
      // the skin goes in and out.
      const sk = solve(rest([0, 0, 0], 0, build));
      const [e, w] = [sk.pos[J.FOREARM_R], sk.pos[J.HAND_R]];
      const d = e.map((q, k) => q - w[k]);
      const L = Math.hypot(...d);
      const out = [0.3, 0.37, 0.44, 0.51, 0.58].map(f => {
        let m = 0;
        for (let i = 0; i < v.length; i += STRIDE) {
          const p = [0, 1, 2].map(k => v[i + k] - w[k]);
          const t = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (L * L);
          const q = p.map((c, k) => c - d[k] * t);
          const r = Math.hypot(...q);
          // On the arm's outer side alone: the hip's plates are close by on its inner one.
          if (v[i + 8] == GLOSS && Math.abs(t - f) < 0.02 && r < 0.09 && q[0] > 0) {
            m = Math.max(m, r);
          }
        }
        return m;
      });
      for (let i = 1; i < out.length; i++) {
        expect(out[i]).toBeGreaterThan(out[i - 1] - 0.0005);
        // Straight: each the middle of its neighbours, to a millimetre.
        if (i + 1 < out.length) {
          expect(Math.abs(out[i] - (out[i - 1] + out[i + 1]) / 2)).toBeLessThan(0.001);
        }
      }
    }
  });
});
