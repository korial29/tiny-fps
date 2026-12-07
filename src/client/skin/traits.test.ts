import { afterEach, describe, expect, it } from 'vitest';
import { CALM, createFace, expression, POSE } from '../face/expression';
import { CH, EYE, MOUTH_X, lipLine } from '../face/features';
import { smokes } from '../soldier/cigar';
import { HAIRLINE_F, HAIRLINE_M, browAt, female, hairline, onHead } from './head';
import { lines } from './shape/lines';
import { FEMALE, MALE, sex } from './traits';

describe('the faces of the two sexes', () => {
  afterEach(() => female(0));

  it('keeps his traits and hers apart, each picked by fem', () => {
    expect(sex(0)).toBe(MALE);
    expect(sex(1)).toBe(FEMALE);
    expect(MALE).not.toEqual(FEMALE);
    // A square, broad chin and a defined jaw on him; softer and smaller on her.
    expect(MALE.chin[0]).toBeGreaterThan(FEMALE.chin[0]);
    expect(MALE.chin[4]).toBeGreaterThan(FEMALE.chin[4]);
    expect(MALE.angle[0]).toBeGreaterThan(FEMALE.angle[0]);
    expect(MALE.brow).toBeGreaterThan(FEMALE.brow);
  });

  it('carves the jaw and the chin from the table alone', () => {
    const chin = (): number => onHead(0, 1.595);
    const angle = (): number => onHead(0.059, 1.597);
    const [c0, a0] = [chin(), angle()];
    const [chinOut, angleOut] = [MALE.chin[0], MALE.angle[0]];
    try {
      MALE.chin[0] = chinOut + 0.004;
      MALE.angle[0] = angleOut + 0.004;
      // Farther out is farther toward the front (z falls): the numbers move the mesh.
      expect(chin()).toBeLessThan(c0 - 0.001);
      expect(angle()).not.toBe(a0);
    } finally {
      MALE.chin[0] = chinOut;
      MALE.angle[0] = angleOut;
    }
    expect(chin()).toBe(c0);
    // Hers is another surface at the chin.
    female(1);
    expect(chin()).not.toBe(c0);
  });

  it('starts a new face at the stern rest pose, with no smile', () => {
    const w = createFace(3).w;
    expect(w).toEqual(expression(POSE.NEUTRAL, 3));
    expect(w[CH.SMILE]).toBe(0);
    expect(w[CH.BROW_DOWN]).toBeGreaterThan(0.5);
    expect(w[CH.FROWN]).toBeGreaterThan(0);
    expect(POSE.NEUTRAL.some(([ch]) => ch == CH.SMILE)).toBe(false);
  });

  it('clenches the cigar for a bare-faced man only, never the woman or the ninja', () => {
    const man = {
      lod: 3,
      build: 0,
      helmets: false,
      ninja: false,
      xeno: false,
      isHunter: false,
      down: false,
    };
    expect(smokes(man)).toBe(true);
    expect(smokes({ ...man, build: 1 })).toBe(false);
    expect(smokes({ ...man, ninja: true })).toBe(false);
    const w = (bite: boolean) => {
      const f = createFace(1);
      for (let i = 0; i < 120; i++) {
        f.update(1 / 60, { ...CALM, bite });
      }
      return f.w;
    };
    expect(w(true)[CH.BITE]).toBe(1);
    expect(w(false)[CH.BITE]).toBe(0);
    // The bite takes the place of the pressed lips.
    expect(w(true)[CH.PRESS]).toBe(0);
    expect(w(false)[CH.PRESS]).toBeGreaterThan(0);
  });

  it('draws the hairline as a curve with no flat steps and no overshoot', () => {
    for (const [keys, f] of [
      [HAIRLINE_M, 0],
      [HAIRLINE_F, 1],
    ] as const) {
      female(f);
      for (let k = 0; k < keys.length - 1; k++) {
        const [a, b] = [keys[k], keys[k + 1]];
        const [lo, hi] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
        if (a[1] == b[1]) {
          // A level stretch of the hairline, kept level on purpose (over the ear).
          continue;
        }
        const up = b[1] > a[1];
        let prev = hairline(a[0]);
        expect(prev).toBeCloseTo(a[1], 9);
        for (let i = 1; i <= 40; i++) {
          const v = hairline(a[0] + ((b[0] - a[0]) * i) / 40);
          expect(v).toBeGreaterThanOrEqual(lo - 1e-9);
          expect(v).toBeLessThanOrEqual(hi + 1e-9);
          // Monotone toward the next key, and moving at every sample, the key's own included.
          expect(up ? v - prev : prev - v).toBeGreaterThanOrEqual(-1e-9);
          expect(Math.abs(v - prev)).toBeGreaterThan(0);
          prev = v;
        }
      }
    }
  });

  it("has the nape's height at pi, not the forehead's", () => {
    for (const [keys, f] of [
      [HAIRLINE_M, 0],
      [HAIRLINE_F, 1],
    ] as const) {
      female(f);
      expect(hairline(Math.PI)).toBeCloseTo(keys[keys.length - 1][1], 9);
      expect(hairline(Math.PI)).not.toBeCloseTo(keys[0][1], 3);
    }
  });

  it('paints no expression line on the brows, the lips, the eyes or the hair, and none on her forehead', () => {
    // Lips, the middle of the brow, the eye, above the hairline.
    expect(lines(0.01, lipLine(0.01), 0.1, 3)).toBe(1);
    expect(lines(MOUTH_X - 0.005, lipLine(MOUTH_X - 0.005), 0.3, 3)).toBe(1);
    expect(lines(0.03, browAt(0.03)[0], 0.5, 3)).toBe(1);
    expect(lines(EYE[0], EYE[1], 0.5, 3)).toBe(1);
    expect(lines(0.03, hairline(0.4) + 0.02, 0.4, 3)).toBe(1);
    // None at all on the far levels.
    expect(lines(0.01, 1.7, 0.1, 0)).toBe(1);
    // His forehead is lined, hers is smooth.
    const forehead = (): number[] => {
      const out: number[] = [];
      for (let y = 1.715; y < 1.76; y += 0.0015) {
        out.push(lines(0.02, y, 0.2, 3));
      }
      return out;
    };
    expect(MALE.lines[3]).toBeGreaterThan(0);
    expect(Math.min(...forehead())).toBeLessThan(1);
    expect(FEMALE.lines[3]).toBe(0);
    female(1);
    expect(forehead().every(v => v == 1)).toBe(true);
  });
});
