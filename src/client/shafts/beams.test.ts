// The few beams of a frame: the nearest, and none that comes or goes at once.
import { describe, expect, it } from 'vitest';
import type { Beam } from '../render/scene';
import { createBeams } from './beams';
import { BEAM } from './data';

const row = Array.from({ length: 40 }, (_, i): Beam => ({
  ...{ at: [i * 2.4, 3, 0], end: [i * 2.4, 0, 5], axis: 2, r: 0.6, share: 1 },
  box: [
    [-99, 0, 0],
    [99, 8, 20],
  ],
}));
const ahead = [1, 0, 0, 0, 1, 0, 0, 0, -1];

describe('the beams of a frame', () => {
  it('are the nearest, no more than the shader loops over', () => {
    const b = createBeams(row);
    expect(b.pick([48, 1.7, 9], ahead)).toBe(BEAM.most);
    expect(b.at[0]).toBeCloseTo(48, 4);
    expect(b.pick([48, 1.7, 300], ahead)).toBe(0);
    expect([3, 7, 11].map(i => b.axis[i])).toEqual([0, 0, 0]);
    expect(createBeams([]).pick([0, 0, 0], ahead)).toBe(0);
  });

  it('fade in and out as the eye walks by and turns', () => {
    const b = createBeams(row);
    const seen = (x: number, yaw: number) => {
      b.pick([x, 1.7, 9], [1, 0, 0, 0, 1, 0, -Math.sin(yaw), 0, -Math.cos(yaw)]);
      const w = new Map<number, number>();
      for (let k = 0; k < BEAM.most; k++) {
        if (b.axis[4 * k + 3] > 0) {
          w.set(Math.round(b.at[4 * k] * 10), b.axis[4 * k + 3] / BEAM.gain);
        }
      }
      return w;
    };
    let was = seen(20, 0);
    for (let i = 1; i <= 800; i++) {
      const now = seen(20 + i * 0.05, i * 0.01);
      for (const k of new Set([...was.keys(), ...now.keys()])) {
        expect(Math.abs((now.get(k) ?? 0) - (was.get(k) ?? 0))).toBeLessThan(0.25);
      }
      was = now;
    }
  });
});
