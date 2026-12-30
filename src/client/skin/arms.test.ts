import { WRIST_END } from './data/wrist';
import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT, axis, rest, solve } from '../rig';
import { Q, body, skin } from './pose';
import { cut } from './severed';
import { archer } from '../ninja/pose';
import { eyesOf, hairOf, palette } from './head';
import { POSE, expression } from '../face/expression';
import { LIMB } from '../../shared/types';
import { JACKET, FLESH, draw, at, bend, dist, piece, CAP_ } from '../../../test/skin';

describe('skin', () => {
  it('gives each runner his own look, the same for everyone: one of nine hair colours, a shaved head among them, one of five irises', () => {
    const ids = Array.from({ length: 200 }, (_, i) => i);
    expect(new Set(ids.map(i => String(hairOf(i)))).size).toBe(9);
    expect(new Set(ids.map(i => String(eyesOf(i)))).size).toBe(5);
    expect(hairOf(7)).toBe(hairOf(7));
    // A shaved head is the skin's colour in its shadow: reddish, darker than the skin.
    const shaved = ids
      .map(id => hairOf(id))
      .find(h => h[0] > 0.4 && h[0] < 0.55 && h[0] > h[2] * 1.5)!;
    expect(shaved[0]).toBeLessThan(FLESH[0]);
    // The irises run from dark brown to a pale blue.
    const blue = ids.map(id => eyesOf(id)).filter(e => e[2] > e[0]);
    expect(blue.length).toBeGreaterThan(40);
  });

  it('bends an arm like one: a straight forearm under a folded elbow, a deltoid that does not spin', () => {
    for (const lod of [1, 3]) {
      const s = body(lod);
      /** Per drawn corner of the part (the right arm's by default) its rest place and where it is drawn. */
      const corners = (v: number[], pick: (p: number[]) => boolean, part: number = LIMB.ARM_R) =>
        Array.from(s.t, (k, h) => ({ p: [...s.v.slice(k * 6, k * 6 + 3)], q: at(v, h), h }))
          .filter(({ p, h }) => s.l![Math.floor(h / 3)] == part && pick(p))
          .map(({ p, q }) => [p, q] as [number[], Vec3]);
      // The elbow folded 130 degrees: the forearm's sleeve, from just under the elbow to the cuff,
      // stays as far from the forearm's bone as it is at rest, all along it.
      const p = bend(JOINT.FOREARM_R, axis([1, 0, 0], 2.3));
      const { pos } = solve(p);
      const [e, w] = [pos[JOINT.FOREARM_R], pos[JOINT.HAND_R]];
      const d = [w[0] - e[0], w[1] - e[1], w[2] - e[2]];
      const n = Math.hypot(...d);
      const off = (q: Vec3) => {
        const r = [q[0] - e[0], q[1] - e[1], q[2] - e[2]];
        const k = (r[0] * d[0] + r[1] * d[1] + r[2] * d[2]) / (n * n);
        return Math.hypot(r[0] - k * d[0], r[1] - k * d[1], r[2] - k * d[2]);
      };
      for (const [, q] of corners(draw(lod, p), ([x, y]) => x > 0.15 && y > 0.98 && y < 1.14)) {
        expect(off(q)).toBeGreaterThan(0.02);
        // A soldier's forearm, thick by the elbow.
        expect(off(q)).toBeLessThan(0.09);
      }
      // The upper arm turned a radian about itself: the sleeve turns, the shoulder's cap and the
      // torso under it hardly move.
      const t = bend(JOINT.ARM_R, axis([0.103, -0.995, 0], 1));
      const [rest0, turned] = [draw(lod), draw(lod, t)];
      const moved = (pick: (p: number[]) => boolean, part?: number) => {
        const before = corners(rest0, pick, part);
        return Math.max(...corners(turned, pick, part).map(([, q], i) => dist(q, before[i][1])));
      };
      expect(moved(([x, y]) => x > 0.15 && y > 1.36 && y < 1.55, LIMB.NONE)).toBeLessThan(0.01);
      expect(moved(([x, y]) => x > 0.15 && y > 1.15 && y < 1.25)).toBeGreaterThan(0.03);
    }
  });

  it('sets the arms off the chest: the armpits and the insides of the sleeves are in shadow', () => {
    for (const lod of [0, 1, 3]) {
      const { v, o } = body(lod);
      /** The mean light of the vertices whose position and normal pass `pick`. */
      const light = (pick: (p: number[], n: number[]) => boolean) => {
        const g = Array.from(o).filter((_, i) =>
          pick([...v.slice(i * 6, i * 6 + 3)], [...v.slice(i * 6 + 3, i * 6 + 6)]),
        );
        expect(g.length).toBeGreaterThan(0);
        return g.reduce((a, b) => a + b, 0) / g.length;
      };
      const chest = light(([x, y], n) => Math.abs(x) < 0.08 && y > 1.15 && y < 1.4 && n[2] < -0.8);
      const side = light(
        ([x, y], n) => y > 1.15 && y < 1.37 && Math.abs(x) < 0.175 && x * n[0] > 0.8 * Math.abs(x),
      );
      const inner = light(
        ([x, y], n) => y > 1.1 && y < 1.3 && Math.abs(x) > 0.14 && x * n[0] < -0.8 * Math.abs(x),
      );
      const outer = light(
        ([x, y], n) => y > 1.1 && y < 1.3 && Math.abs(x) > 0.2 && x * n[0] > 0.8 * Math.abs(x),
      );
      expect(chest).toBeGreaterThan(0.95);
      expect(outer).toBeGreaterThan(0.95);
      expect(side).toBeLessThan(0.75);
      expect(inner).toBeLessThan(0.75);
    }
    // In the open, it is the palette's own colour; the cut's middle too.
    expect(Math.max(...body(1).o)).toBe(1);
    expect(cut(1, LIMB.ARM_R)[0].o.at(-1)).toBe(1);
  });

  it('hangs the arms from armpits 6 cm under the shoulder joints, not from the chest', () => {
    const shoulder = solve(rest()).pos[JOINT.ARM_R][1];
    const { v, t, l } = body(1);
    // The trunk's triangles (not an arm's, a leg's or the head's) out at the shoulders' width: the
    // shoulder's side, which the sleeve hangs from. Its lowest point is the armpit.
    const low = Math.min(
      ...Array.from(t, (k, i) => [k, l![Math.floor(i / 3)]])
        .filter(([k, part]) => part === LIMB.NONE && Math.abs(v[k * 6]) > 0.2)
        .map(([k]) => v[k * 6 + 1]),
    );
    // 10 cm until the user raised them (2026-11-09).
    expect(shoulder - low).toBeGreaterThan(0.05);
    expect(shoulder - low).toBeLessThan(0.08);
  });

  it("keeps the armpit right side out under an arm raised to the yumi's full draw (#753)", () => {
    // The area of the right armpit's skin (at rest 1.3 to 1.47 m high) turned inside out: its
    // triangles facing against their vertices' normals. All on the chest, its floor stayed 20 cm
    // under the arm and the arm's first strip hung there inside out, a dark sheet (369 cm² near,
    // 635 close); on the arm's swing (PIT_FLOOR), the ninja's armpit rises with it. The marine's
    // skin keeps its weights: his plates are cut along the armhole.
    const from = rest();
    const pal = Array.from({ length: 64 }, () => [1, 1, 1]);
    const inside = (lod: number, pitch: number) => {
      const s = body(lod, 0, true);
      skin([], s, solve(archer(from, solve(from), 0, pitch, 1, 1, true).pose), pal);
      let area = 0;
      for (let i = 0; i < s.t.length; i += 3) {
        const [a, b, c] = [s.t[i] * 6, s.t[i + 1] * 6, s.t[i + 2] * 6];
        if (s.v[a] < 0.02 || s.v[a + 1] < 1.3 || s.v[a + 1] > 1.47) {
          continue;
        }
        const u = [0, 1, 2].map(d => Q[b + d] - Q[a + d]);
        const v = [0, 1, 2].map(d => Q[c + d] - Q[a + d]);
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const m = [0, 1, 2].map(d => Q[a + 3 + d] + Q[b + 3 + d] + Q[c + 3 + d]);
        const k = n[0] * m[0] + n[1] * m[1] + n[2] * m[2];
        area += k < -0.2 * Math.hypot(...n) * Math.hypot(...m) ? Math.hypot(...n) / 2 : 0;
      }
      return area * 1e4;
    };
    // The same mesh as the marine's, whose weights it leaves alone.
    for (const lod of [1, 3]) {
      const [man, ninja] = [body(lod), body(lod, 0, true)];
      expect(ninja.v).toBe(man.v);
      expect(ninja.t).toBe(man.t);
      expect(ninja.w).not.toEqual(man.w);
    }
    for (const pitch of [0, -0.5, 0.5]) {
      expect(inside(1, pitch)).toBeLessThan(150);
      expect(inside(3, pitch)).toBeLessThan(400);
    }
  });

  it('picks a hair colour per runner at random, the same for every viewer', () => {
    const ids = Array.from({ length: 16 }, (_, i) => i + 1);
    const hair = ids.map(id => hairOf(id));
    expect(ids.map(id => hairOf(id))).toEqual(hair);
    expect(new Set(hair.map(String)).size).toBeGreaterThanOrEqual(5);
    // Into the palette's hair region; the default is the old dark brown.
    expect(palette(JACKET, hair[3])[4]).toBe(hair[3]);
    expect(palette(JACKET)[4]).toEqual([0.09, 0.07, 0.06]);
  });

  it('skins a runner near in under a millisecond, close in a few', () => {
    const p = bend(JOINT.THIGH_R, axis([1, 0, 0], 1));
    const out: number[] = [];
    skin(out, body(1), solve(p), palette(JACKET));
    const t = performance.now();
    for (let i = 0; i < 200; i++) {
      out.length = 0;
      skin(out, body(1), solve(p), palette(JACKET));
    }
    // A shared CI runner is some five times slower than a desk, and the body grew (#86): 0.8 ms
    // near on a desk, up to 5.3 on a runner.
    expect((performance.now() - t) / 200).toBeLessThan(8);
    const u = performance.now();
    for (let i = 0; i < 50; i++) {
      out.length = 0;
      skin(out, body(3), solve(p), palette(JACKET));
    }
    // Close, 2.6 ms on a desk with the hard face (#116); runners took 12.6 against 12, then 16.2
    // against 15 under coverage: the bound only catches a many-fold slowdown.
    expect((performance.now() - u) / 50).toBeLessThan(25);
    // With a face in a full expression, its channels added before the pose: the same bound.
    const w = expression(POSE.WINCE, 3);
    const f = performance.now();
    for (let i = 0; i < 50; i++) {
      out.length = 0;
      skin(out, body(3), solve(p), palette(JACKET), w);
    }
    expect((performance.now() - f) / 50).toBeLessThan(25);
  });

  describe('cut', () => {
    const LIMBS = [LIMB.HEAD, LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R];
    const CAP = CAP_;
    const tris = (s: { t: Uint16Array }, n = s.t.length / 3) =>
      Array.from({ length: n }, (_, i) => [...s.t.slice(i * 3, i * 3 + 3)].join());

    it('splits the skin into the body and the limb: every triangle once, plus the cut faces', () => {
      for (const lod of [0, 1, 3]) {
        const whole = body(lod);
        for (const limb of LIMBS) {
          const [rest, piece] = cut(lod, limb);
          const caps = [rest, piece].map(s => [...s.c].filter(c => c == CAP).length / 3);
          expect(caps[0]).toBeGreaterThanOrEqual(4);
          expect(caps[1]).toBe(caps[0]);
          // The caps come last, so the rest is whole's triangles, each once.
          const kept = [
            ...tris(rest, rest.c.length / 3 - caps[0]),
            ...tris(piece, piece.c.length / 3 - caps[1]),
          ];
          expect(kept.sort()).toEqual(tris(whole).sort());
          expect(rest.w.length).toBe(whole.w.length + 1);
          // Both faces fan from the one new vertex, the same edge each way round.
          const fan = (s: { t: Uint16Array }, k: number) => s.t[s.t.length - 3 * k + 2];
          expect(fan(rest, 1)).toBe(whole.w.length);
          expect(fan(piece, 1)).toBe(whole.w.length);
        }
      }
    });

    it('cuts where the limb meets the trunk: the head at the neck, an arm at the shoulder, a leg at the hip', () => {
      const ys = (limb: number) => {
        const [, piece] = cut(1, limb);
        return [...piece.t].map(i => piece.v[i * 6 + 1]);
      };
      const xs = (limb: number) => {
        const [, piece] = cut(1, limb);
        return [...piece.t].map(i => piece.v[i * 6]);
      };
      expect(Math.min(...ys(LIMB.HEAD))).toBeGreaterThan(1.54);
      expect(Math.max(...ys(LIMB.HEAD))).toBeCloseTo(1.8, 2);
      // To the point that closes the cuff, inside the palm (WRIST_END): hands() draws the hand.
      expect(Math.min(...ys(LIMB.ARM_R))).toBeCloseTo(WRIST_END[0], 2);
      expect(Math.max(...ys(LIMB.ARM_R))).toBeLessThan(1.45);
      expect(Math.min(...xs(LIMB.ARM_R))).toBeGreaterThan(0.1);
      expect(Math.max(...xs(LIMB.ARM_L))).toBeLessThan(-0.1);
      expect(Math.max(...ys(LIMB.LEG_L))).toBeLessThan(0.95);
      expect(Math.min(...ys(LIMB.LEG_L))).toBeCloseTo(0, 2);
      expect(Math.max(...xs(LIMB.LEG_L))).toBeLessThan(0.01);
      expect(Math.min(...xs(LIMB.LEG_R))).toBeGreaterThan(-0.01);
    });

    it('closes both pieces: every edge has a twin, but the rims of the pieces of the face', () => {
      for (const limb of LIMBS) {
        for (const s of cut(1, limb)) {
          const dir = new Set<string>();
          for (let i = 0; i < s.t.length; i += 3) {
            for (let k = 0; k < 3; k++) {
              dir.add(`${s.t[i + k]} ${s.t[i + ((k + 1) % 3)]}`);
            }
          }
          for (const key of dir) {
            const [a, b] = key.split(' ');
            if (!dir.has(`${b} ${a}`)) {
              expect(piece(s, +a)).toBe(true);
            }
          }
        }
      }
    });

    it('draws the cut faces glowing red-orange, unlit, and the rest of the skin lit', () => {
      const out: number[] = [];
      skin(out, cut(1, LIMB.ARM_R)[0], solve(rest()), palette(JACKET));
      const rows = (v: number[]) =>
        Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
      // The eyes' specks glow too, white.
      const speck = (r: number[]) => r[6] == 1.3 && r[9] == 1.3;
      const [glowing, lit] = [-2, -1].map(l => rows(out).filter(r => r[8] == l && !speck(r)));
      expect(glowing.length).toBeGreaterThan(15);
      expect(lit.length + glowing.length).toBe(rows(out).filter(r => !speck(r)).length);
      for (const r of glowing) {
        expect(r[6]).toBeGreaterThan(1);
        expect(r[6]).toBeGreaterThan(r[7] * 2);
        expect(r[7]).toBeGreaterThan(r[9]);
      }
      const plain: number[] = [];
      skin(plain, body(1), solve(rest()), palette(JACKET));
      expect(rows(plain).every(r => r[8] == -1 || speck(r))).toBe(true);
    });
  });
});
