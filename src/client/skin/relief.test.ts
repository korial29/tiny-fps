import { describe, expect, it } from 'vitest';
import { BUILD } from '../rig';
import { body } from './pose';
import { SKULL, SKULL_M, female, scalp, section } from './head';
import { NOSE_OUT, noseCap } from './nose';
import { relief } from './relief';

/** Whether the skin `s` has a vertex at the rest point `p` (on the man's frame), to 0.1 mm. */
const has = (s: { v: Float32Array; w: Float32Array; u?: Float32Array }, p: number[]) => {
  // Hers on his rest mesh's places (u), where her head is made before it is fitted to her.
  const v = s.u ?? s.v;
  for (let i = 0; i < s.w.length; i++) {
    if (Math.hypot(...[0, 1, 2].map(k => v[i * 6 + k] - p[k])) < 1e-4) {
      return true;
    }
  }
  return false;
};

describe("the man's measured face", () => {
  it('stands within a few centimetres of the skull, the nose furthest out, and fades toward the ears', () => {
    let most = 0;
    for (let y = 1.56; y <= 1.8; y += 0.004) {
      for (let aq = 0; aq <= 1.6; aq += 0.02) {
        const d = relief(aq, y);
        expect(Number.isFinite(d)).toBe(true);
        expect(Math.abs(d)).toBeLessThan(0.035);
        most = Math.max(most, d);
      }
    }
    // The nose's tip, on the middle of the face.
    expect(most).toBeGreaterThan(0.01);
    expect(relief(0, 1.66)).toBeGreaterThan(relief(0.5, 1.66) + 0.005);
    // By the ears the table is all but the skull.
    expect(Math.abs(relief(1.44, 1.66))).toBeLessThan(0.004);
  });

  it('is the same on both sides: the table is mirrored about the front', () => {
    // relief() takes the angle off the front, so a face sampled from either side reads the same; a
    // step either way from the middle reads the same too, the samples mirrored there.
    for (const y of [1.6, 1.63, 1.66, 1.7, 1.74]) {
      expect(relief(0.01, y)).toBeCloseTo(relief(0.01 + 1e-9, y), 9);
      expect(relief(0, y)).toBeGreaterThanOrEqual(relief(0.03, y) - 0.002);
    }
  });

  it('caps the nose with its nostrils, a fan from the middle facing out and down', () => {
    for (const close of [false, true]) {
      const rings = noseCap(close);
      expect(rings.length).toBe(close ? 16 : 9);
      expect(rings[0].length).toBe(close ? 28 : 14);
      // The first ring is the middle, one point.
      expect(new Set(rings[0].map(q => q.p.join())).size).toBe(1);
      // Mirrored left to right: the ring from the top, round one way and the other.
      for (const ring of rings) {
        for (let i = 1; i < ring.length; i++) {
          const [a, b] = [ring[i].p, ring[ring.length - i].p];
          expect(a[0]).toBeCloseTo(-b[0], 9);
          expect(a[1]).toBeCloseTo(b[1], 9);
          expect(a[2]).toBeCloseTo(b[2], 9);
        }
      }
      // Shade only in the nostrils, off the middle.
      const g = rings.flat().map(q => q.g);
      expect(Math.max(...g)).toBeGreaterThan(0.5);
      expect(Math.min(...g)).toBe(0);
    }
    // Out of the cap is forward (-z) and down.
    expect(NOSE_OUT[2]).toBeLessThan(-0.8);
    expect(NOSE_OUT[1]).toBeLessThan(0);
  });

  it('caps both builds near and close, each on its own nose, and not the far head', () => {
    const tip = noseCap(true)[0][0].p;
    expect(has(body(3), tip)).toBe(true);
    expect(has(body(1), noseCap(false)[0][0].p)).toBe(true);
    expect(has(body(0), tip)).toBe(false);
    const hers = noseCap(true, 1)[0][0].p;
    expect(has(body(3, BUILD.FEMALE), hers)).toBe(true);
    expect(has(body(3, BUILD.FEMALE), tip)).toBe(false);
    // The same vertices on both (female.test.ts checks the rest of them).
    expect(body(3, BUILD.FEMALE).w.length).toBe(body(3).w.length);
  });

  it("keeps the woman's skull and the hair laid on it", () => {
    // Her rows are SKULL's (her jaw tapered on them), his SKULL_M's.
    female(1);
    const hers = section(1.6);
    expect(hers).toEqual(section(1.6, SKULL));
    female(0);
    const his = section(1.6);
    expect(his).toEqual(section(1.6, SKULL_M));
    expect(his).not.toEqual(hers);
    // scalp() lays hair on the skull it is given, his by default.
    expect(scalp(0.5, 1.7, 0, SKULL)).not.toEqual(scalp(0.5, 1.7));
  });
});
