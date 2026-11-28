import { describe, expect, it } from 'vitest';
import { BREATH_HZ, LOOK_EVERY, idle, lookOf } from './idle';

describe('idle', () => {
  it('breathes the weapon up at the top of a breath and down at its bottom', () => {
    const top = idle(0.25 / BREATH_HZ, 1);
    const bottom = idle(0.75 / BREATH_HZ, 1);
    expect(top.at[1]).toBeCloseTo(0.004);
    expect(bottom.at[1]).toBeCloseTo(-0.004);
    expect(top.nose).toBeGreaterThan(0);
    expect(bottom.nose).toBeLessThan(0);
  });

  it('stays within millimetres and a degree', () => {
    for (let t = 0; t < 16; t += 0.05) {
      const { at, roll } = idle(t, 1);
      expect(Math.hypot(...at)).toBeLessThan(0.006);
      expect(Math.abs(roll)).toBeLessThan(0.02);
    }
  });

  it('is still once its holder walks', () => {
    const { at, roll, nose } = idle(1.3, 0);
    expect([...at, roll, nose].every(v => v === 0)).toBe(true);
  });

  it("looks at the gun's side once every LOOK_EVERY seconds, and only for a moment", () => {
    expect(lookOf(LOOK_EVERY - 1)).toBe(1);
    expect(lookOf(2 * LOOK_EVERY - 1)).toBe(1);
    expect(lookOf(1.5)).toBe(0);
    expect(lookOf(4)).toBe(0);
    expect(idle(LOOK_EVERY - 1, 0).look).toBe(0);
  });
});
