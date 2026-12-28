import { describe, expect, it } from 'vitest';
import { FORT } from '../../shared/fort/level';
import { PLACES } from '../../shared/fort/places';
import { LAMPS, LIT } from './data';
import { createLamps } from './lamps';

describe('the fort’s lamps', () => {
  it('lights the nearest to the eye, leaving the shots their lights', () => {
    const lamps = createLamps();
    expect(LAMPS.length).toBeGreaterThan(LIT);
    for (const { points } of PLACES.rounds) {
      const lit = lamps(points[0]);
      expect(lit.length).toBeLessThanOrEqual(LIT);
      expect(lit.length).toBeGreaterThan(0);
    }
  });

  it('brings a lamp in and out by degrees as the eye goes by', () => {
    const lamps = createLamps();
    const at = (x: number) =>
      new Map(lamps([x, 1.6, 20]).map(l => [`${l.p}`, l.color[0]] as const));
    let before = at(-34);
    for (let x = -33.9; x < 34; x += 0.1) {
      const now = at(x);
      for (const k of new Set([...before.keys(), ...now.keys()])) {
        expect(Math.abs((now.get(k) ?? 0) - (before.get(k) ?? 0)), `${k} at ${x}`).toBeLessThan(
          0.4,
        );
      }
      before = now;
    }
  });

  it('hangs its wall lamps on a wall and the others under a roof', () => {
    for (const { at, yaw } of LAMPS) {
      const [dx, dz] = yaw === undefined ? [0, 0] : [Math.sin(yaw) * 0.05, Math.cos(yaw) * 0.05];
      const p = [at[0] + dx, at[1] + (yaw === undefined ? 0.05 : 0), at[2] + dz];
      expect(
        FORT.brushes.some(b => [0, 1, 2].every(i => b.min[i] <= p[i] && b.max[i] >= p[i])),
        `${at}`,
      ).toBe(true);
    }
  });
});
