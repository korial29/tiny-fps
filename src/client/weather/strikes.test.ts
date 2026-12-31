import { describe, expect, it } from 'vitest';
import { STRIKE } from './data';
import { flashOf, strikeAt, strikeOf } from './strikes';

const ids = Array.from({ length: 2000 }, (_, i) => i);

describe('the storm’s strikes', () => {
  it('are the same each time they are asked for, inside their slot, thunder after light', () => {
    for (const id of ids) {
      const s = strikeOf(id);
      expect(s).toEqual(strikeOf(id));
      if (s) {
        expect(strikeAt(s.at)).toEqual(s);
        expect(strikeAt(s.at + 2)).toEqual(s);
        expect(s.heard).toBeGreaterThan(s.at + 1);
        expect(Math.hypot(s.dx, s.dz)).toBeCloseTo(1);
      }
    }
  });

  it('leave some slots quiet, and most strikes far', () => {
    const all = ids.map(strikeOf).filter(s => s !== undefined);
    expect(all.length / ids.length).toBeCloseTo(STRIKE.chance, 1);
    expect(all.filter(s => s.power < 0.5).length).toBeGreaterThan(all.length * 0.6);
  });

  it('flash twice at most, between 0 and 1, dark before and after', () => {
    const s = ids.map(strikeOf).find(x => x !== undefined)!;
    let rises = 0;
    let last = 0;
    for (let t = -0.5; t < 3; t += 0.01) {
      const f = flashOf(s, s.at + t);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThanOrEqual(1);
      rises += f > last + 0.2 ? 1 : 0;
      last = f;
    }
    expect(rises).toBe(2);
    expect(flashOf(s, s.at - 0.01)).toBe(0);
    expect(last).toBeLessThan(0.01);
  });
});
