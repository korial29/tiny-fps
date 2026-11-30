import { describe, expect, it } from 'vitest';
import { BEACH, BUNKER, ZED } from '../../shared/beach';
import { STRIDE } from '../mesh';
import { SEAT, corpse } from './corpse';

describe('the dead man at the console', () => {
  const o: number[] = [];
  corpse(o);
  const count = o.length / STRIDE;

  it('is whole triangles within a vertex budget', () => {
    expect(count % 3).toBe(0);
    expect(count).toBeGreaterThan(1000);
    expect(count).toBeLessThan(45000);
  });

  it('has no unlit glow and only finite numbers', () => {
    for (let i = 0; i < o.length; i += STRIDE) {
      expect(o[i + 8]).not.toBe(-2);
    }
    expect(o.every(Number.isFinite)).toBe(true);
  });

  it('keeps his back in front of the chair back', () => {
    const [x, z] = [BUNKER.ROOM[1] + SEAT[0], ZED / 2 + SEAT[1]];
    const floor = BUNKER.LOW + SEAT[2];
    let rear = Infinity;
    for (let i = 0; i < o.length; i += STRIDE) {
      if (o[i + 1] > floor && o[i + 1] < floor + 1.07 && Math.abs(o[i + 2] - z) < 0.26) {
        rear = Math.min(rear, o[i]);
      }
    }
    // The hair threads down his back may brush the cushion by a few centimetres.
    expect(rear).toBeGreaterThanOrEqual(x - 0.22 - 0.03);
  });
});

describe('the bunker turned the way its hatch opens', () => {
  it('has the console used from the red side and a 24-step stair', () => {
    expect(BEACH.station?.front?.[0]).toBeCloseTo(0);
    expect(BEACH.station?.front?.[1]).toBeCloseTo(-1);
    expect(BUNKER.STEPS).toBe(24);
  });
});
