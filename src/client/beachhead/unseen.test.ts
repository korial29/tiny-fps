import { describe, expect, it } from 'vitest';
import { ROWS } from '../../shared/beachhead/climb';
import { gy } from '../../shared/beachhead/ground';
import { mapOf } from '../../shared/maps';
import { shore } from '../landfall/shore';
import { STRIDE } from '../mesh';
import { LIP, overLip, sunFirst } from './unseen';

const def = mapOf('landfall', 'assault');

describe('what the cliffs hide (overLip)', () => {
  it('has rock or ground all along its line', () => {
    const [x, y] = LIP;
    for (const { z0, z1, back, deck, x: faces } of ROWS) {
      for (let z = z0 + 0.01; z < z1; z += 0.2) {
        const rock = x > faces[faces.length - 1] + 0.4 && x < back ? deck : -Infinity;
        expect(Math.max(rock, gy(x, z)), `z ${z}`).toBeGreaterThan(y);
      }
    }
  });

  /** Whether a triangle whose top is at (x, y, z) is drawn for `eye`. */
  const shown = (top: number[], eye: number[]) => {
    const at = (p: number[]) => [...p, 0, 1, 0, 0, 0, 0, 0];
    const [x, y, z] = top;
    const v = [at(top), at([x + 1, y - 1, z]), at([x, y - 1, z + 1])].flat();
    const run = {
      n: 1,
      first: Int32Array.of(0),
      count: Int32Array.of(3),
      box: new Float32Array(6),
    };
    return !!overLip(v, [run])(new Float32Array(16), eye)[0];
  };
  it('hides what stands under the line from an eye over the lip, and nothing else', () => {
    // From the cliffs' foot the eye's line climbs steeply over the lip.
    expect(shown([120, 34, 60], [78, 5, 60])).toBe(false);
    expect(shown([120, 46, 60], [78, 5, 60])).toBe(true);
    // From a barge the same trench's top shows.
    expect(shown([120, 34, 60], [-100, 2, 60])).toBe(true);
    // Up on the clifftop, before the lip or off the beach's ends, all of it.
    expect(shown([120, 30, 60], [112, 32, 60])).toBe(true);
    expect(shown([102, 20, 60], [78, 5, 60])).toBe(true);
    expect(shown([120, 30, 160], [78, 5, 60])).toBe(true);
    expect(shown([120, 30, 60], [78, 5, -30])).toBe(true);
  });
});

describe('sunFirst', () => {
  it('keeps every triangle of the sand, and puts most of them where they cast nothing', () => {
    const v = shore(def);
    const [out, lit] = sunFirst(v, def.sun.dir);
    expect(out.length).toBe(v.length);
    const sum = (o: number[]) => o.reduce((a, b) => a + b, 0);
    expect(sum(out)).toBeCloseTo(sum(v), 0);
    expect(lit % 3).toBe(0);
    expect(lit).toBeGreaterThan((0.7 * v.length) / STRIDE);
  });
});
