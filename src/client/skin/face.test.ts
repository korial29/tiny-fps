import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import {} from '../rig';
import { beardOf, female, jaw, palette } from './head';
import { body } from './pose';
import {
  CH,
  EYE,
  IRIS_R,
  KIND,
  MOUTH_X,
  POCKET,
  PUPIL_R,
  TONES,
  ball,
  lipLine,
} from '../face/features';
import {
  JACKET,
  TRIM,
  PANTS,
  FLESH,
  HAIR,
  UPPER,
  SOLE,
  GLOVE,
  same,
  draw,
  corners,
  FLESH_,
  WHITE_,
  IRIS_,
  LIP_,
  BROW_,
  STUBBLE_,
  PUPIL_,
  LASH_,
} from '../../../test/skin';

describe('skin', () => {
  it('dresses the runner in regions: jacket in the team colour, dark trim, trousers, skin, hair, shoes, gloves', () => {
    const v = draw(1);
    const rows = Array.from({ length: v.length / STRIDE }, (_, i) => ({
      y: v[i * STRIDE + 1],
      x: v[i * STRIDE],
      layer: v[i * STRIDE + 8],
      c: [v[i * STRIDE + 6], v[i * STRIDE + 7], v[i * STRIDE + 9]],
    }));
    const of = (c: number[]) => rows.filter(r => same(r.c, c));
    // Unlit only the light caught in the eyes.
    expect(rows.every(r => r.layer == -1 || same(r.c, [1.3, 1.3, 1.3]))).toBe(true);
    const jacket = of(JACKET);
    // Less of it since the webbing (UPPER, like the boots) covers the chest and the waist.
    expect(jacket.length).toBeGreaterThan(500);
    expect(Math.min(...jacket.map(r => r.y))).toBeGreaterThan(0.9);
    expect(Math.max(...jacket.map(r => r.y))).toBeLessThan(1.55);
    expect(JACKET.map(c => c * 0.5)).toEqual(TRIM);
    const trim = of(TRIM);
    expect(trim.length).toBeGreaterThan(50);
    expect(trim.every(r => r.y > 0.9 && r.y < 1.56)).toBe(true);
    const pants = of(PANTS);
    // To mid-calf, where the boots start.
    expect(pants.length).toBeGreaterThan(500);
    expect(Math.max(...pants.map(r => r.y))).toBeLessThan(1.02);
    const skin = of(FLESH);
    expect(skin.length).toBeGreaterThan(100);
    expect(Math.min(...skin.map(r => r.y))).toBeGreaterThan(1.5);
    expect(Math.min(...of(HAIR).map(r => r.y))).toBeGreaterThan(1.62);
    expect(of(HAIR).length).toBeGreaterThan(30);
    // Boots to mid-calf; nothing on the trunk (the user, 2026-11-09: no webbing).
    const [boots, webbing] = [of(UPPER).filter(r => r.y < 0.9), of(UPPER).filter(r => r.y > 0.9)];
    expect(Math.max(...boots.map(r => r.y))).toBeLessThan(0.43);
    expect(boots.length).toBeGreaterThan(100);
    expect(webbing).toHaveLength(0);
    expect(Math.max(...of(SOLE).map(r => r.y))).toBeLessThan(0.07);
    const gloves = of(GLOVE);
    expect(gloves.length).toBeGreaterThan(60);
    expect(gloves.every(r => Math.abs(r.x) > 0.15 && r.y < 0.99 && r.y > 0.7)).toBe(true);
  });

  it('gives the runner two eyes: a white ball in each socket, an iris on its front, a darker pupil in its middle', () => {
    for (const lod of [1, 3]) {
      const s = body(lod);
      const [white, iris, pupil] = [WHITE_, IRIS_, PUPIL_].map(c => corners(s, c));
      for (const p of [white, iris, pupil]) {
        // Both sides of the nose, at the eyes' height, on the front of the face (-z).
        expect(p.some(q => q[0] > 0.015)).toBe(true);
        expect(p.some(q => q[0] < -0.015)).toBe(true);
        expect(p.every(q => q[1] > 1.67 && q[1] < 1.71 && q[2] < -0.06)).toBe(true);
      }
      // The iris is on the ball, just in front of it; the pupil within its radius of the eye's middle.
      for (const q of iris) {
        const d = ball(Math.abs(q[0]), q[1]) - q[2];
        expect(d).toBeGreaterThan(0);
        expect(d).toBeLessThan(0.001);
        expect(Math.hypot(Math.abs(q[0]) - EYE[0], q[1] - EYE[1])).toBeLessThan(IRIS_R + 1e-6);
      }
      for (const q of pupil) {
        expect(Math.hypot(Math.abs(q[0]) - EYE[0], q[1] - EYE[1])).toBeLessThan(PUPIL_R + 1e-4);
      }
      // The ball is round: its middle stands 5 mm out of its rim.
      const front = Math.min(...white.map(q => q[2]));
      const rim = white.filter(q => Math.abs(q[1] - EYE[1]) > 0.0085 && q[2] < -0.07);
      expect(Math.min(...rim.map(q => q[2])) - front).toBeGreaterThan(0.003);
    }
    const colors = palette(JACKET);
    expect(colors[PUPIL_].reduce((a, b) => a + b)).toBeLessThan(0.1);
    expect(colors[IRIS_].reduce((a, b) => a + b)).toBeLessThan(0.4);
    // The eye's own body, headless, has no eyes.
    expect([...body(2).c].includes(WHITE_)).toBe(false);
    expect(body(2).m).toHaveLength(0);
  });

  it('carves a face into the close head: a nose, lids of their own over the top and the bottom of the irises, lips, a jaw over the neck, ears', () => {
    const s = body(3);
    // The skin, shaved or not.
    const flesh = corners(s, FLESH_, STUBBLE_, 23);
    // Rows round the eye at fixed heights, a step apart from its middle: the socket's opening is cut
    // along them, and it frames the lids the same wherever the mouth puts the rows under it.
    const heights = new Set(
      Array.from({ length: s.w.length }, (_, i) => i)
        .filter(i => s.g[i] == KIND.HEAD)
        .map(i => Math.round(s.v[i * 6 + 1] * 1e5)),
    );
    for (let k = -4; k < 4; k++) {
      expect(heights.has(Math.round((EYE[1] + (k + 0.5) * 0.003) * 1e5))).toBe(true);
    }
    // The nose's tip is the front of the face, about 2 cm out of the lips and the brow.
    const tip = flesh.reduce((a, b) => (b[2] < a[2] ? b : a));
    expect(Math.abs(tip[0])).toBeLessThan(0.002);
    // Short enough that the face is in thirds: the brow, the nose's base, the chin.
    expect(tip[1]).toBeGreaterThan(1.655);
    expect(tip[1]).toBeLessThan(1.665);
    const front = (y: number) =>
      Math.min(
        ...flesh.filter(p => Math.abs(p[0]) < 0.002 && Math.abs(p[1] - y) < 0.003).map(p => p[2]),
      );
    expect(front(1.608) - tip[2]).toBeGreaterThan(0.015);
    expect(front(1.708) - tip[2]).toBeGreaterThan(0.018);
    // The ears lean back with the nose's ridge, their top behind their lobe, and stand out of the
    // head behind: their back edge further out than their front one (the user, 2026-11-14).
    const ear = Array.from({ length: s.w.length }, (_, i) => i)
      .filter(i => s.g[i] == KIND.EAR && s.v[i * 6] > 0)
      .map(i => [s.v[i * 6], s.v[i * 6 + 1], s.v[i * 6 + 2]]);
    const [crest, lobe] = [0, 1].map(k =>
      ear.reduce((a, b) => ((k ? b[1] < a[1] : b[1] > a[1]) ? b : a)),
    );
    expect(crest[2]).toBeGreaterThan(lobe[2] + 0.008);
    expect(crest[1] - lobe[1]).toBeGreaterThan(0.055);
    const [fore, aft] = [0, 1].map(k =>
      ear.reduce((a, b) => ((k ? b[2] > a[2] : b[2] < a[2]) ? b : a)),
    );
    expect(aft[0]).toBeGreaterThan(fore[0] + 0.004);
    // The mouth does not stand out of the face: the lips are no further forward than the chin.
    expect(front(1.63)).toBeGreaterThan(front(1.596) - 0.0005);
    expect(front(1.621)).toBeGreaterThan(front(1.596));
    // The jaw's lower edge rises all the way from the chin to under the ear, no corner at its angle (the
    // user, 2027-01-01: it rose twice as fast there); hers stays low to her angle, then rises steeply (the user, 2026-11-14).
    const line = Array.from({ length: 18 }, (_, i) => jaw(0.1 * i + 0.3)[0]);
    line.slice(1).forEach((y, i) => {
      expect(y - line[i]).toBeGreaterThan(0.0005);
      expect(y - line[i]).toBeLessThan(0.005);
    });
    female(1);
    expect(jaw(1.3)[0] - jaw(0)[0]).toBeLessThan(0.013);
    expect(jaw(1.75)[0] - jaw(1.3)[0]).toBeGreaterThan(0.025);
    female(0);
    // The chin stands 2.5 cm over the throat under it.
    expect(front(1.575) - front(1.594)).toBeGreaterThan(0.02);
    // The lids: the upper one's edge under the top of the iris, the lower one's over its bottom,
    // both in front of the ball; a line of lashes along the upper one's.
    const of = (k: number) =>
      Array.from({ length: s.w.length }, (_, i) => i)
        .filter(i => s.g[i] == k && s.v[i * 6] > 0)
        .map(i => [...s.v.slice(i * 6, i * 6 + 3)]);
    const [up, low] = [of(KIND.LID_U), of(KIND.LID_L)];
    const mid = (l: number[][]) => l.filter(p => Math.abs(p[0] - EYE[0]) < 0.002);
    const upEdge = Math.min(...mid(up).map(p => p[1]));
    const lowEdge = Math.max(...mid(low).map(p => p[1]));
    expect(upEdge).toBeLessThan(EYE[1] + IRIS_R);
    expect(upEdge).toBeGreaterThan(EYE[1] + PUPIL_R);
    expect(lowEdge).toBeGreaterThan(EYE[1] - IRIS_R);
    expect(lowEdge).toBeLessThan(EYE[1] - PUPIL_R);
    for (const p of [...up, ...low]) {
      expect(p[2]).toBeLessThan(ball(p[0], p[1]) - 0.0005);
    }
    const lash = corners(s, LASH_);
    expect(lash.length).toBeGreaterThan(20);
    expect(lash.every(p => Math.abs(Math.abs(p[0]) - EYE[0]) < 0.0175)).toBe(true);
    // Lips under the nose, ears out of the sides.
    // The caruncles, the pink mounds in the eyes' inner corners, are the lip's colour too: told
    // from the lips by their height, at the eyes.
    const pink = corners(s, LIP_);
    const [caruncles, lips] = [pink.filter(p => p[1] > 1.65), pink.filter(p => p[1] <= 1.65)];
    expect(caruncles.length).toBeGreaterThan(0);
    expect(
      caruncles.every(
        p => Math.abs(Math.abs(p[0]) - EYE[0]) < 0.0175 && Math.abs(p[1] - EYE[1]) < 0.004,
      ),
    ).toBe(true);
    expect(lips.length).toBeGreaterThan(30);
    expect(lips.every(p => Math.abs(p[0]) < 0.025 && p[1] > 1.609 && p[1] < 1.634)).toBe(true);
    for (const side of [1, -1]) {
      expect(flesh.some(p => p[0] * side > 0.083 && p[1] > 1.66 && p[1] < 1.7)).toBe(true);
    }
  });

  it('paints the brows along the arch of the brow ridge, level at rest, and a shaved beard under the cheekbones, their edges soft', () => {
    const s = body(3);
    const brows = corners(s, BROW_);
    for (const side of [1, -1]) {
      const b = brows.filter(p => p[0] * side > 0);
      expect(b.length).toBeGreaterThan(30);
      expect(b.every(p => Math.abs(p[0]) > 0.005 && Math.abs(p[0]) < 0.06 && p[2] < -0.07)).toBe(
        true,
      );
      // Over the eyes (1.69), the inner end no more than a millimetre or two under the arch.
      const at = (x: number) => {
        const ys = b.filter(p => Math.abs(Math.abs(p[0]) - x) < 0.004).map(p => p[1]);
        return (Math.max(...ys) + Math.min(...ys)) / 2;
      };
      expect(at(0.03)).toBeGreaterThan(1.706);
      expect(at(0.03)).toBeLessThan(1.72);
      expect(Math.abs(at(0.03) - at(0.014))).toBeLessThan(0.004);
    }
    // The beard: under the nose, around the mouth, along the jaw.
    const beard = corners(s, STUBBLE_);
    expect(beard.length).toBeGreaterThan(150);
    expect(beard.every(p => p[1] < 1.672 && p[1] > 1.57)).toBe(true);
    expect(beard.some(p => p[0] > 0.04) && beard.some(p => p[0] < -0.04)).toBe(true);
    // Soft edges: the hairline, the brows and the beard are blends of two colours, so they do
    // not step with the head's grid.
    for (const col of [4, BROW_, STUBBLE_]) {
      const soft = [...s.cm].filter((m, i) => s.c2[i] == col && m > 0.05 && m < 0.95);
      expect(soft.length).toBeGreaterThan(40);
    }
    // How dark the beard is is the runner's: none to full.
    const none = palette(JACKET, undefined, undefined, false, TONES[1], 0);
    expect(none[STUBBLE_]).toEqual(none[FLESH_]);
    expect(palette(JACKET)[STUBBLE_][0]).toBeLessThan(none[FLESH_][0] * 0.8);
    expect(new Set(Array.from({ length: 40 }, (_, i) => beardOf(i))).size).toBe(4);
  });

  it('gives the far head, too coarse to carve, a mark for each eye, each brow and the mouth, and a nose: 31 vertices', () => {
    const s = body(0);
    const marks = Array.from({ length: s.w.length }, (_, i) => i).filter(i => s.g[i] == KIND.MARK);
    expect(marks).toHaveLength(31);
    const at = marks.map(i => [...s.v.slice(i * 6, i * 6 + 3)]);
    // On the front of the face, the nose's tip 2 cm out of it.
    expect(at.every(p => p[2] < -0.07 && p[1] > 1.6 && p[1] < 1.72)).toBe(true);
    expect(Math.min(...at.map(p => p[2]))).toBeLessThan(-0.11);
    const dark = corners(s, LASH_);
    expect(dark.some(p => p[0] > 0.02) && dark.some(p => p[0] < -0.02)).toBe(true);
    expect(dark.every(p => Math.abs(p[1] - EYE[1]) < 0.01)).toBe(true);
    // No lids, no balls, no channels: nothing of it moves.
    expect([...s.g].some(k => k == KIND.LID_U || k == KIND.WHITE || k == KIND.IRIS)).toBe(false);
    expect(s.m).toHaveLength(0);
    // The carved levels have no marks.
    expect([...body(1).g, ...body(3).g].includes(KIND.MARK)).toBe(false);
  });

  it('opens the mouth on teeth: the lower lip whole on the jaw, the line between the lips going back', () => {
    const s = body(3);
    const all = Array.from({ length: s.w.length }, (_, i) => i);
    const at = (i: number) => [...s.v.slice(i * 6, i * 6 + 3)];
    /** How far the jaw at full moves each vertex it moves. */
    const jaw = new Map<number, number[]>();
    s.m[CH.JAW].i.forEach((v, k) => jaw.set(v, [...s.m[CH.JAW].d.slice(k * 6, k * 6 + 3)]));
    // Two rows of teeth, close only: as many on the jaw as on the skull, the lower row under the
    // upper one and all the way down with the jaw.
    const teeth = all.filter(i => s.g[i] == KIND.TEETH);
    expect(teeth.length).toBeGreaterThan(40);
    expect(body(1).g.includes(KIND.TEETH)).toBe(false);
    const low = teeth.filter(i => jaw.has(i));
    const up = teeth.filter(i => !jaw.has(i));
    expect(low.length).toBe(up.length);
    expect(low.every(i => jaw.get(i)![1] < -0.015)).toBe(true);
    const mean = (l: number[]) => l.reduce((a, i) => a + at(i)[1], 0) / l.length;
    expect(mean(up)).toBeGreaterThan(mean(low) + 0.003);
    // The lower lip moves as one: in the mouth's middle every vertex of it as far down as the
    // others (half of it on the jaw stretched it into a slab).
    const lip = all.filter(i => {
      const [x, y, z] = at(i);
      const dy = y - lipLine(Math.abs(x));
      return s.g[i] == KIND.HEAD && z < 0 && Math.abs(x) < 0.01 && dy < -0.0005 && dy > -0.006;
    });
    expect(lip.length).toBeGreaterThan(5);
    const drops = lip.map(i => jaw.get(i)?.[1] ?? 0);
    expect(Math.max(...drops) - Math.min(...drops)).toBeLessThan(0.0015);
    // The line itself stays on the skull and goes back behind the teeth.
    const line = all.filter(i => {
      const [x, y, z] = at(i);
      return (
        s.g[i] == KIND.HEAD &&
        z < 0 &&
        Math.abs(x) < MOUTH_X / 2 &&
        Math.abs(y - lipLine(Math.abs(x))) < 0.0002
      );
    });
    expect(line.length).toBeGreaterThan(2);
    for (const i of line) {
      const d = jaw.get(i)!;
      expect(Math.abs(d[1])).toBeLessThan(0.001);
      expect(d[2]).toBeGreaterThan(POCKET * 0.5);
    }
  });
});
