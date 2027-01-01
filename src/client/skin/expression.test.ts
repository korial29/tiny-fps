import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { rest, solve } from '../rig';
import { body, skin } from './pose';
import { TEETH, eyesOf, hairOf, palette, shaved } from './head';
import {
  CH,
  CHANNELS,
  EYE,
  KIND,
  MOUTH_X,
  PUPIL_R,
  TONES,
  ball,
  lidEdge,
  lookIn,
  lookOf,
  toneOf,
} from '../face/features';
import { POSE, expression } from '../face/expression';
import { JACKET, dist, FLESH_, LIP_ } from '../../../test/skin';

describe('skin', () => {
  describe('the face', () => {
    const colors = palette(JACKET);
    /** The close skin's vertices drawn with the face `w`, by rest vertex: [x, y, z, nx, ny, nz, r, g, layer, b]. */
    const drawn = (w?: ArrayLike<number>, lod = 3) => {
      const out: number[] = [];
      const s = body(lod);
      skin(out, s, solve(rest()), colors, w);
      const by: number[][] = [];
      s.t.forEach((k, i) => (by[k] = out.slice(i * STRIDE, (i + 1) * STRIDE)));
      return by;
    };
    const s = body(3);
    const ids = Array.from({ length: s.w.length }, (_, i) => i);
    const kind = (k: number, right = true) =>
      ids.filter(i => s.g[i] == k && s.v[i * 6] > 0 == right);
    /** The head's vertices near (x, y) on the front of the face, both sides when x is not 0. */
    const near = (x: number, y: number, r = 0.004) =>
      ids.filter(
        i =>
          s.g[i] == KIND.HEAD &&
          s.v[i * 6 + 2] < -0.05 &&
          Math.hypot(Math.abs(s.v[i * 6]) - x, s.v[i * 6 + 1] - y) < r,
      );
    const moved = (a: number[][], b: number[][], list: number[], axis: number) =>
      list.reduce((m, i) => m + b[i][axis] - a[i][axis], 0) / list.length;
    const still = drawn();
    const one = (ch: number, k = 1) => {
      const w = new Float32Array(CHANNELS);
      w[ch] = k;
      return w;
    };

    it('draws the rest mesh with no face, and with a face at rest: the channels add nothing at 0', () => {
      expect(drawn(new Float32Array(CHANNELS))).toEqual(still);
      expect(s.m).toHaveLength(CHANNELS);
      // The body under the neck is in no channel.
      for (const { i } of s.m) {
        expect([...i].every(k => s.v[k * 6 + 1] > 1.55)).toBe(true);
      }
    });

    it('blinks: the upper lids come down onto the lower ones, over the irises, on the ball all the way, and go back', () => {
      const edge = (d: number[][]) => {
        const lid = kind(KIND.LID_U).filter(i => Math.abs(s.v[i * 6] - EYE[0]) < 0.002);
        return lid.map(i => d[i]).reduce((a, b) => (b[1] < a[1] ? b : a));
      };
      const [open, shut] = [edge(still), edge(drawn(one(CH.BLINK)))];
      expect(open[1]).toBeGreaterThan(EYE[1] + 0.003);
      // Shut: at the lower lid's edge, 9 mm down, under the whole pupil and nearly all the iris.
      expect(shut[1]).toBeLessThan(lidEdge(false, 0) + 0.0005);
      expect(open[1] - shut[1]).toBeGreaterThan(0.008);
      expect(shut[1]).toBeLessThan(EYE[1] - PUPIL_R);
      // Half way the lid is on the ball, in front of it; on the straight line from open to shut
      // (BLINK alone) its edge would be in the ball.
      const half = one(CH.BLINK, 0.5);
      const chord = edge(drawn(half));
      half[CH.BLINK_MID] = 1;
      const on = edge(drawn(half));
      expect(on[2]).toBeLessThan(ball(on[0], on[1]) - 0.0005);
      expect(on[2]).toBeLessThan(chord[2]);
      // Shut too, at every vertex of the lid.
      const all = drawn(one(CH.BLINK));
      for (const i of kind(KIND.LID_U)) {
        expect(all[i][2]).toBeLessThan(ball(all[i][0], all[i][1]) - 0.0003);
      }
      // Nothing but the lids moves, and they reopen where they were.
      for (const i of ids.filter(i => s.g[i] != KIND.LID_U)) {
        expect(all[i].slice(0, 3)).toEqual(still[i].slice(0, 3));
      }
      expect(drawn(one(CH.BLINK, 0))).toEqual(still);
    });

    it('turns the gaze: the irises slide on the balls, both to the same side, and stay within the whites', () => {
      const middle = (d: number[][], right: boolean) => {
        const p = kind(KIND.IRIS, right).map(i => d[i]);
        return [0, 1, 2].map(e => p.reduce((m, q) => m + q[e], 0) / p.length);
      };
      for (const right of [true, false]) {
        const [at, to, up] = [still, drawn(one(CH.LOOK_X)), drawn(one(CH.LOOK_Y))].map(d =>
          middle(d, right),
        );
        // To the runner's right (+x) in both eyes, 4 to 5 mm; up 3 mm.
        expect(to[0] - at[0]).toBeGreaterThan(0.004);
        expect(to[0] - at[0]).toBeLessThan(0.0055);
        expect(up[1] - at[1]).toBeGreaterThan(0.0025);
        expect(Math.abs(to[1] - at[1])).toBeLessThan(1e-5);
      }
      // At the end of its travel every point of the iris is still on the ball, inside its rim.
      for (const [gx, gy] of [
        [1, 0],
        [-1, 0],
        [0.7, 0.7],
        [-0.7, -0.7],
      ]) {
        const w = one(CH.LOOK_X, gx);
        w[CH.LOOK_Y] = gy;
        w[CH.LOOK_IN] = lookIn(gx, gy);
        const d = drawn(w);
        for (const i of [...kind(KIND.IRIS), ...kind(KIND.IRIS, false)]) {
          const [x, y, z] = d[i];
          expect(
            ((Math.abs(x) - EYE[0]) / 0.0152) ** 2 + ((y - EYE[1]) / 0.0099) ** 2,
          ).toBeLessThan(1);
          // Just off the ball, whichever way: LOOK_IN takes it back along the ball's curve.
          const off = ball(Math.abs(x), y) - z;
          expect(off).toBeGreaterThan(0.0001);
          expect(off).toBeLessThan(0.001);
        }
      }
      // Only the irises move.
      const d = drawn(one(CH.LOOK_X));
      expect(ids.filter(i => s.g[i] != KIND.IRIS).every(i => d[i][0] == still[i][0])).toBe(true);
    });

    it('moves the right features with each channel: the brows, the jaw, the corners of the mouth, the lower lids', () => {
      const [brow, inner, chin, corner, cheek] = [
        near(0.03, 1.713),
        near(0.012, 1.711),
        near(0, 1.59, 0.006),
        near(0.0245, 1.6268),
        near(0.04, 1.65, 0.006),
      ];
      for (const l of [brow, inner, chin, corner, cheek]) {
        expect(l.length).toBeGreaterThan(1);
      }
      const d = (ch: number) => drawn(one(ch));
      // The brows up 3 to 5 mm; nothing at the mouth.
      const up = d(CH.BROW_UP);
      expect(moved(still, up, brow, 1)).toBeGreaterThan(0.003);
      expect(moved(still, up, brow, 1)).toBeLessThan(0.0055);
      expect(Math.abs(moved(still, up, corner, 1))).toBeLessThan(1e-4);
      // A frown: their inner ends down, more than the arch; pain: the inner ends up.
      const down = d(CH.BROW_DOWN);
      expect(moved(still, down, inner, 1)).toBeLessThan(-0.003);
      expect(moved(still, down, inner, 1)).toBeLessThan(moved(still, down, brow, 1) - 0.001);
      expect(moved(still, d(CH.BROW_PAIN), inner, 1)).toBeGreaterThan(0.002);
      // The jaw: the chin 1.5 to 2.5 cm down, nothing above the upper lip, the mouth dark between.
      const jaw = d(CH.JAW);
      expect(-moved(still, jaw, chin, 1)).toBeGreaterThan(0.015);
      expect(-moved(still, jaw, chin, 1)).toBeLessThan(0.025);
      // Across the mouth's width. Past its corners the cheek stretches from higher up (2027-01-01: started on the lips'
      // line, it was a crease from the mouth to the ear), and from under the cheekbone: the eyes, the lids, the ears' tops still.
      const unmoved = (low: number, wide: number) =>
        ids
          .filter(i => s.v[i * 6 + 1] > low && Math.abs(s.v[i * 6]) < wide)
          .every(i => jaw[i][1] == still[i][1]);
      expect(unmoved(1.63, MOUTH_X)).toBe(true);
      expect(unmoved(1.65, 1)).toBe(true);
      const mouth = kind(KIND.HEAD).filter(i => jaw[i][6] < 0.03 && still[i][6] > 0.1);
      expect(mouth.length).toBeGreaterThan(2);
      // A smile: the corners up and out, the cheeks up; a frown of the mouth: the corners down.
      const smile = d(CH.SMILE);
      expect(moved(still, smile, corner, 1)).toBeGreaterThan(0.003);
      expect(moved(still, smile, cheek, 1)).toBeGreaterThan(0.001);
      const out = corner.reduce((m, i) => m + Math.abs(smile[i][0]) - Math.abs(still[i][0]), 0);
      expect(out / corner.length).toBeGreaterThan(0.002);
      expect(Math.abs(moved(still, smile, brow, 1))).toBeLessThan(1e-4);
      expect(moved(still, d(CH.FROWN), corner, 1)).toBeLessThan(-0.002);
      // The lips off the teeth: the teeth are pieces of their own (KIND.TEETH). Those showing
      // are the palette's teeth colour in shade (at most 0.82 of it), always darker than the eye
      // whites (0.85 and over), which an assertion on the colour alone mistook for them.
      const grit = d(CH.GRIT);
      const lit = kind(KIND.TEETH).filter(i => grit[i][6] > 0.5);
      expect(lit.length).toBeGreaterThan(4);
      for (const i of lit) {
        expect(grit[i][6]).toBeLessThanOrEqual(colors[TEETH][0] * 0.82);
        expect(grit[i][6]).toBeLessThan(0.8);
      }
      // Baring them parts the lips: the upper lip's edge rises off the teeth.
      expect(moved(still, grit, near(0.004, 1.6385, 0.004), 1)).toBeGreaterThan(0);
      // A squint: the lower lids' edges up.
      const lower = kind(KIND.LID_L).filter(i => Math.abs(s.v[i * 6] - EYE[0]) < 0.002);
      const top = (x: number[][]) => Math.max(...lower.map(i => x[i][1]));
      expect(top(d(CH.SQUINT)) - top(still)).toBeGreaterThan(0.002);
      // Unit normals whatever the face.
      for (const w of [expression(POSE.SHOUT, 4), expression(POSE.WINCE, 9), lookOf(11)]) {
        for (const r of drawn(w)) {
          expect(Math.hypot(r[3], r[4], r[5])).toBeCloseTo(1, 4);
        }
      }
    });

    it('wears each expression on the features it is made of, and is back at rest with it gone', () => {
      const [brow, chin, corner] = [near(0.012, 1.711), near(0, 1.59, 0.006), near(0.0245, 1.6268)];
      const lidGap = (d: number[][]) => {
        const at = (k: number) =>
          kind(k)
            .filter(i => Math.abs(s.v[i * 6] - EYE[0]) < 0.002)
            .map(i => d[i][1]);
        return Math.min(...at(KIND.LID_U)) - Math.max(...at(KIND.LID_L));
      };
      const open = lidGap(still);
      expect(open).toBeGreaterThan(0.008);
      const of = (pose: number[][]) => drawn(expression(pose));
      // Effort and focus: the brows down, the eyes narrowed; in effort the mouth open to breathe.
      for (const pose of [POSE.EFFORT, POSE.FOCUS]) {
        const d = of(pose);
        expect(moved(still, d, brow, 1)).toBeLessThan(-0.0015);
        expect(lidGap(d)).toBeLessThan(open - 0.001);
        expect(lidGap(d)).toBeGreaterThan(open * 0.5);
      }
      expect(-moved(still, of(POSE.EFFORT), chin, 1)).toBeGreaterThan(0.004);
      expect(-moved(still, of(POSE.FOCUS), chin, 1)).toBeLessThan(0.001);
      // A wince and the face of one down: the eyes shut or nearly, the mouth's corners down.
      for (const pose of [POSE.WINCE, POSE.DOWN]) {
        const d = of(pose);
        expect(lidGap(d)).toBeLessThan(open * 0.2);
        expect(moved(still, d, corner, 1)).toBeLessThan(-0.001);
      }
      // A shout: the jaw wide, the brows hard down, the eyes open.
      const shout = of(POSE.SHOUT);
      expect(-moved(still, shout, chin, 1)).toBeGreaterThan(0.015);
      expect(moved(still, shout, brow, 1)).toBeLessThan(-0.003);
      expect(lidGap(shout)).toBeGreaterThan(open * 0.5);
      // A grin: the corners up, the jaw nearly shut, the eyes open.
      const grin = of(POSE.GRIN);
      expect(moved(still, grin, corner, 1)).toBeGreaterThan(0.003);
      expect(-moved(still, grin, chin, 1)).toBeLessThan(0.004);
      expect(lidGap(grin)).toBeGreaterThan(open * 0.5);
      // Gone, the face is the rest one again: no channel leaves anything behind.
      expect(drawn(expression([]))).toEqual(still);
    });

    it('gives two players two faces and one player one face: the shape, the skin, the hair, the eyes, the beard', () => {
      const [a, b] = [drawn(lookOf(1)), drawn(lookOf(2))];
      expect(drawn(lookOf(1))).toEqual(a);
      const head = ids.filter(i => s.v[i * 6 + 1] > 1.6);
      const apart = Math.max(
        ...head.map(i => dist(a[i].slice(0, 3) as Vec3, b[i].slice(0, 3) as Vec3)),
      );
      // Millimetres, not centimetres: two people, not two species.
      expect(apart).toBeGreaterThan(0.002);
      expect(apart).toBeLessThan(0.02);
      // The body under the neck is the same.
      for (const i of ids.filter(i => s.v[i * 6 + 1] < 1.55)) {
        expect(a[i]).toEqual(b[i]);
      }
      // Each trait within its range, the expressions' channels left at 0; no two of 30 players alike.
      const looks = Array.from({ length: 30 }, (_, i) => lookOf(i));
      for (const w of looks) {
        expect(w).toHaveLength(CHANNELS);
        expect([...w.slice(0, CH.WIDTH)].every(v => v == 0)).toBe(true);
        expect([...w.slice(CH.WIDTH)].every(v => Math.abs(v) <= 1.25)).toBe(true);
        expect(w[CH.HAIR]).toBeGreaterThanOrEqual(0);
      }
      expect(new Set(looks.map(w => w.join())).size).toBe(30);
      // A face is not the same on both sides.
      const lop = drawn(one(CH.ASYM));
      const [r, l] = [true, false].map(right =>
        ids.filter(
          i => s.g[i] == KIND.HEAD && s.v[i * 6] > 0.02 == right && Math.abs(s.v[i * 6]) > 0.02,
        ),
      );
      const lift = (list: number[]) => Math.max(...list.map(i => lop[i][1] - still[i][1]));
      expect(lift(r)).toBeGreaterThan(lift(l) + 0.001);
      // The skin: six tones, the same for every viewer, in the palette with its lips and its shades.
      const people = Array.from({ length: 200 }, (_, i) => i);
      expect(new Set(people.map(i => String(toneOf(i)))).size).toBe(TONES.length);
      expect(toneOf(5)).toBe(toneOf(5));
      const dark = palette(JACKET, undefined, undefined, false, TONES[5]);
      expect(dark[FLESH_]).toBe(TONES[5]);
      expect(dark[LIP_][0]).toBeLessThan(TONES[5][0]);
      expect(palette(JACKET)[FLESH_]).toBe(TONES[1]);
      // On the two darkest the hair is dark or shaved, the eyes brown.
      for (const i of people.filter(i => TONES.indexOf(toneOf(i)) > 3)) {
        expect(shaved(i) || hairOf(i)[0] < 0.25).toBe(true);
        expect(eyesOf(i)[2]).toBeLessThan(0.1);
      }
    });
  });
});
