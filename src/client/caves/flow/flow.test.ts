import { describe, expect, it } from 'vitest';
import { FLOWS, NICHES, kindOf } from '../../../shared/caves/flow.data';
import { spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { Vec3 } from '../../mesh';
import { GLOWS } from '../data';
import { LAWNS } from '../dress/lawn.data';
import type { Spot } from '../dress/spot';
import { skirt, tiers } from './melt';
import { huesAt } from './stretch';

const lairs = CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at));
const spot = (): Spot => ({
  out: [],
  big: [],
  p: [0, 0, 0],
  n: [1, 0, 0],
  l: 1,
  r: () => 0.5,
  slot: () => 0,
});
/** The widest a piece is from its middle, in its lower and in its upper half. */
const halves = (v: number[], mid: number) => {
  const wide = [0, 0];
  for (let i = 0; i < v.length; i += 10) {
    const k = v[i + 1] > mid ? 1 : 0;
    wide[k] = Math.max(wide[k], Math.hypot(v[i], v[i + 2]));
  }
  return wide;
};

describe('the flowstone', () => {
  it('hides no find and no lair', () => {
    for (const [x, z, y, r] of FLOWS) {
      for (const p of [...CAVES_PLACES.finds.map(f => f.at), ...lairs]) {
        expect(Math.hypot(x - p[0], y - p[1], z - p[2]), `${x} ${z}`).toBeGreaterThan(r + 0.9);
      }
    }
    for (const [x, z, y] of NICHES) {
      expect(spanAt(x, y + 0.9, z), `${x} ${z}`).toBeTruthy();
    }
    expect(new Set(FLOWS.map((_, i) => kindOf(i))).size).toBe(3);
  });

  it('is widest at its foot, never a mushroom (the user, 2026-12-28)', () => {
    const [a, b] = [spot(), spot()];
    tiers(a, 2, 3, 5);
    skirt(b, () => 2, 4);
    const [low, high] = halves(a.big, 1.5);
    expect(low).toBeGreaterThan(high);
    const [foot, rim] = halves(b.big, -2);
    expect(foot).toBeGreaterThan(rim);
  });
});

describe('the colours of the caves', () => {
  it('keeps the crystals of the walls to the two hues of their stretch', () => {
    const walls = GLOWS.filter(g => g.kind === 'crystal' || g.kind === 'pool');
    expect(walls.length).toBeGreaterThan(50);
    for (const { at, hue } of walls) {
      expect(huesAt(at), `${at}`).toContain(hue);
    }
    expect(new Set(walls.map(g => g.hue)).size).toBeGreaterThanOrEqual(8);
  });

  it('lays the lawns on the floor, far from any fight but the guards’ in the open', () => {
    for (const { at } of LAWNS) {
      const floor = spanAt(at[0], at[1] + 1, at[2])?.[0];
      expect(Math.abs((floor ?? 99) - at[1]), `${at}`).toBeLessThanOrEqual(0.5);
      for (const { on } of CAVES_PLACES.ambushes.filter(a => a.kind !== 'guard')) {
        const inside = [0, 1, 2].every(k => at[k] >= on.min[k] && at[k] <= on.max[k]);
        expect(inside, `${at as Vec3}`).toBe(false);
      }
    }
  });
});
