import { describe, expect, it } from 'vitest';
import { STRIKE } from './data';
import { flashOf, placed, strikeAt, strikeOf, unplace } from './strikes';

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
    expect(all.filter(s => !s.ahead && s.power < 0.5).length).toBeGreaterThan(
      all.filter(s => !s.ahead).length * 0.6,
    );
  });

  it('stand ahead for 60 %, heard in 1.3 to 3.8 s, the others all round', () => {
    const all = ids.map(strikeOf).filter(s => s !== undefined);
    const ahead = all.filter(s => s.ahead);
    expect(ahead.length / all.length).toBeCloseTo(0.6, 1);
    for (const s of ahead) {
      expect(s.away).toBeGreaterThanOrEqual(450);
      expect(s.away).toBeLessThanOrEqual(1300);
      expect(s.heard - s.at).toBeGreaterThan(1.3);
      expect(s.heard - s.at).toBeLessThan(3.8);
    }
    const others = all.filter(s => !s.ahead);
    expect(others.filter(s => s.dx > 0).length / others.length).toBeCloseTo(0.5, 1);
  });

  it('keep the place they fired at, before the look then, whatever it is later', () => {
    unplace();
    const [s, t] = ids.map(strikeOf).filter(x => x?.ahead) as NonNullable<
      ReturnType<typeof strikeOf>
    >[];
    const first = placed(s, [1, 0]);
    expect(Math.hypot(first.dx, first.dz)).toBeCloseTo(1);
    expect(Math.acos(first.dx)).toBeLessThanOrEqual(STRIKE.aside + 1e-9);
    expect(placed(s, [0, -1])).toEqual(first);
    expect(placed(t, [0, -1]).dz).toBeLessThan(-0.89);
    expect(placed(strikeOf(s.id)!, [-1, 0])).toEqual(first);
    unplace();
    expect(placed(s, [-1, 0]).dx).toBeLessThan(-0.89);
    const far = ids.map(strikeOf).find(x => x && !x.ahead)!;
    expect(placed(far, [1, 0])).toBe(far);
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
