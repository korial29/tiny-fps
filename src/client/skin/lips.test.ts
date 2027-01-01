import { describe, expect, it } from 'vitest';
import { CH, KIND, MOUTH_X, TONES, lipLine } from '../face/features';
import {
  HAIRS,
  INNER,
  IRISES,
  LINE,
  LIP,
  TEETH,
  WHITE,
  female,
  onHead,
  palette,
  tint,
} from './head';
import { gape, lipPaint, onJaw } from './lips';
import { body, mouthed } from './pose';
import { sex } from './traits';

const lum = ([r, g, b]: number[]) => 0.3 * r + 0.59 * g + 0.11 * b;
const colours = (tone: number[], fem: boolean) =>
  palette([0.5, 0.1, 0.1], HAIRS[1], IRISES[0], false, tone, 1, fem);

// The mouth (the user, 2027-01-01: "améliorer le rendu des lèvres").
describe('the lips', () => {
  it('stand out of the face: each over the line between them, the lower one over the hollow under it, to nothing at the corners', () => {
    for (const fem of [0, 1]) {
      female(fem);
      /** How far forward the face is `dy` over the line between the lips, `ax` across. */
      const at = (dy: number, ax = 0.004) => -onHead(ax, lipLine(ax) + dy);
      const [upper, line, lower, under] = [0.0026, 0, -0.0044, -0.0125].map(d => at(d));
      expect(upper - line).toBeGreaterThan(0.0018);
      expect(lower - line).toBeGreaterThan(0.0015);
      expect(lower - under).toBeGreaterThan(0.0025);
      // The rim rolls in: most of the way back within 2 mm of the lip's fullest.
      const corner = at(-0.0044, MOUTH_X) - at(0, MOUTH_X);
      expect(Math.abs(corner)).toBeLessThan(0.0008);
    }
    female(0);
  });

  it('are painted fuller below than above, with a bow, and taper to the corners', () => {
    for (const T of [sex(0), sex(1)]) {
      /** How tall the paint is at `ax`, over the line (1) or under it (-1), at half its strength. */
      const tall = (ax: number, side: number) => {
        let d = 0.001;
        while (lipPaint(ax, side * d, T) > 0.5) {
          d += 0.0001;
        }
        return d;
      };
      expect(tall(0.004, -1)).toBeGreaterThan(tall(0.004, 1) * 1.1);
      expect(tall(0.0065, 1)).toBeGreaterThan(tall(0, 1) + 0.001);
      for (const side of [1, -1]) {
        expect(tall(0.021, side)).toBeLessThan(0.75 * tall(0.0065, side));
        expect(lipPaint(MOUTH_X, side * 0.001, T)).toBe(0);
      }
    }
  });

  it('are darker and redder than the skin on every tone, no lipstick on the man, hers the redder', () => {
    const red = (c: number[]) => c[0] / c[1];
    for (const tone of TONES) {
      const [his, hers] = [colours(tone, false), colours(tone, true)];
      const k = lum(his[LIP]) / lum(tone);
      expect(k).toBeGreaterThan(0.5);
      expect(k).toBeLessThan(0.75);
      expect(red(his[LIP]) / red(tone)).toBeGreaterThan(1.2);
      expect(red(his[LIP]) / red(tone)).toBeLessThan(1.6);
      expect(red(hers[LIP])).toBeGreaterThan(red(his[LIP]));
    }
    // The upper one, which faces down, is shaded more than the lower one.
    const s = body(3);
    const shade = (lo: number, hi: number) => {
      const o = [...s.o].filter((_, i) => {
        const [x, y, z] = s.v.slice(i * 6, i * 6 + 3);
        const dy = y - lipLine(Math.abs(x));
        return s.g[i] == KIND.HEAD && z < 0 && Math.abs(x) < 0.012 && dy > lo && dy < hi;
      });
      return o.reduce((a, b) => a + b, 0) / o.length;
    };
    expect(shade(0.0005, 0.005)).toBeLessThan(shade(-0.005, -0.0005) - 0.08);
  });

  it('open on the dark, round to the corners, the teeth dimmer than the whites of the eyes are bright', () => {
    for (const tone of TONES) {
      const shut = colours(tone, false);
      const open = mouthed(shut, { [CH.JAW]: 1, length: 0 } as ArrayLike<number>);
      expect(shut[INNER]).toEqual(shut[LIP]);
      expect(lum(open[INNER])).toBeLessThan(0.3 * lum(shut[LIP]));
      expect(lum(open[LINE])).toBeLessThan(0.02);
      // In the mouth's shade (shade.ts) they are no brighter than the eyes.
      expect(lum(shut[TEETH]) * 0.8).toBeLessThan(lum(shut[WHITE]));
    }
    // The lower lip goes down less and less to the corner; the chin all the way, whole.
    const drop = [0, 0.008, 0.014, 0.019, 0.023].map(ax => onJaw(ax, -0.001));
    expect(drop[0]).toBe(1);
    drop.slice(1).forEach((d, i) => expect(d).toBeLessThan(drop[i]));
    expect(drop[4]).toBeLessThan(0.35);
    expect(gape(MOUTH_X)).toBe(0);
    expect(onJaw(0.02, -0.02)).toBe(1);
  });

  it('stretch the cheek past their corner with no crease as the jaw opens', () => {
    const STEP = 0.003;
    /** The most the jaw's weight changes slope from a row to the next (3 mm), per centimetre, up and down and across. */
    let [up, across] = [0, 0];
    for (let ax = MOUTH_X + 0.0015; ax < 0.07; ax += 0.0005) {
      for (let dy = -0.03; dy < 0.03; dy += 0.0005) {
        const at = (x: number, y: number) => onJaw(ax + x * STEP, dy + y * STEP);
        const bend = (a: number, b: number) => (Math.abs(a + b - 2 * at(0, 0)) / STEP) * 0.01;
        up = Math.max(up, bend(at(0, 1), at(0, -1)));
        across = ax > MOUTH_X + STEP ? Math.max(across, bend(at(1, 0), at(-1, 0))) : across;
      }
    }
    // They were 0.68 and 0.67, the cheek starting on the line and all of it within 13 mm.
    expect(up).toBeLessThan(0.2);
    expect(across).toBeLessThan(0.2);
    // The upper lip stays on the skull, and the face over it; the cheek past the mouth goes from under the cheekbone.
    expect(onJaw(0.015, 0.001)).toBe(0);
    expect(onJaw(MOUTH_X, 0.0031)).toBe(0);
    expect(onJaw(0.04, 0)).toBeGreaterThan(0.1);
    expect(onJaw(0.04, 0.023)).toBe(0);
    // The cut ends in the corner over two rows, not one, which drew a light nick; whole by the lip's fullest.
    expect(onJaw(0.0217, -0.0006)).toBeLessThan(0.3 * onJaw(0.0217, -0.0016));
  });

  it('leave no crease down the cheek of a posed head, his or hers', () => {
    // At the open mouth's corner the line and the lips' inside go dark together, not one pale between.
    expect(tint(0.0217, lipLine(0.0217), 0.3, true).slice(0, 2)).toEqual([LINE, INNER]);
    expect(tint(0.0217, lipLine(0.0217) - 0.0006, 0.3, true)[2]).toBeGreaterThan(0.8);
    for (const build of [0, 1]) {
      const s = body(3, build);
      const { i, d } = s.m[CH.JAW];
      // The line between her lips is lower, on her own skeleton: found by its colour at the middle.
      const line = s.t[s.c.findIndex((c, k) => c == LINE && Math.abs(s.v[s.t[k] * 6]) < 0.001)];
      const low = s.v[line * 6 + 1] - lipLine(0);
      const turned = new Map([...i].map((v, k) => [v, d[k * 6 + 4]]));
      // The cheek's points from its corner out, each column down: how fast the jaw turns their normals from one to the next.
      const columns = new Map<number, number[][]>();
      for (let v = 0; v < s.w.length; v++) {
        const [x, y, z] = s.v.slice(v * 6, v * 6 + 3);
        const dy = y - low - lipLine(x);
        if (s.g[v] == KIND.HEAD && z < -0.03 && x > 0.034 && x < 0.062 && Math.abs(dy) < 0.02) {
          const at = [...columns.keys()].find(c => Math.abs(c - x) < 0.002) ?? x;
          columns.set(at, [...(columns.get(at) ?? []), [dy, turned.get(v) ?? 0]]);
        }
      }
      expect(columns.size).toBeGreaterThan(3);
      let most = 0;
      for (const c of columns.values()) {
        c.sort((a, b) => a[0] - b[0]);
        // Over 3 mm: the rows at the line are 0.6 mm apart.
        for (const [y0, n0] of c) {
          for (const [y1, n1] of c) {
            most = y1 - y0 > 0.0025 && y1 - y0 < 0.0045 ? Math.max(most, Math.abs(n1 - n0)) : most;
          }
        }
      }
      // They were 0.13 (his) and 0.09 (hers).
      expect(most).toBeLessThan(0.07);
    }
  });

  it('run into the cheek with no ledge at the corner, his and hers, on both sides, shut or open', () => {
    /** How unevenly the skin faces up or down in the 2 mm about the line, just past the corner: lit or dark there, a line. */
    const uneven = (build: number, side: number, jaw: number) => {
      const s = body(3, build);
      const line = s.t[s.c.findIndex((c, k) => c == LINE && Math.abs(s.v[s.t[k] * 6]) < 0.001)];
      const low = s.v[line * 6 + 1] - lipLine(0);
      const { i, d } = s.m[CH.JAW];
      const turned = new Map([...i].map((v, k) => [v, d.slice(k * 6 + 3, k * 6 + 6)]));
      const faces: number[] = [];
      for (let v = 0; v < s.w.length; v++) {
        const [x, y, z, ...n] = s.v.slice(v * 6, v * 6 + 6);
        const ax = x * side;
        if (
          s.g[v] == KIND.HEAD &&
          z < 0 &&
          ax > 0.0235 &&
          ax < 0.0285 &&
          Math.abs(y - low - lipLine(ax)) < 0.002
        ) {
          const p = n.map((q, r) => q + jaw * (turned.get(v)?.[r] ?? 0));
          faces.push(p[1] / Math.hypot(...p));
        }
      }
      expect(faces.length).toBeGreaterThan(3);
      return Math.max(...faces) - Math.min(...faces);
    };
    const all = [0, 0.5, 1].map(jaw =>
      Math.max(...[0, 1].flatMap(build => [1, -1].map(side => uneven(build, side, jaw)))),
    );
    // They were 0.34, 0.35 and 0.55.
    expect(Math.max(...all)).toBeLessThan(0.2);
  });

  it('have no band of light on the cheek at their height: it turns evenly down from the cheekbone to the jaw', () => {
    const s = body(3);
    let most = 0;
    const at: number[][] = [];
    for (let v = 0; v < s.w.length; v++) {
      const [x, y, z, , ny] = s.v.slice(v * 6, v * 6 + 6);
      const dy = y - lipLine(x);
      if (s.g[v] == KIND.HEAD && z < 0 && x > 0.039 && x < 0.056 && dy > -0.002 && dy < 0.008) {
        at.push([x, dy, ny]);
      }
    }
    for (const [x0, y0, n0] of at) {
      for (const [x1, y1, n1] of at) {
        most = Math.abs(x1 - x0) < 0.002 && y1 > y0 ? Math.max(most, Math.abs(n1 - n0)) : most;
      }
    }
    // It was 0.22.
    expect(most).toBeLessThan(0.17);
  });
});
