// The forest's solid as tall as the drawn trees (the user, 2026-12-07: it stood 40 m high, and
// stopped what flew over the trees): each box over the sheet the client draws, and not far over it.
import { describe, expect, it } from 'vitest';
import { BEACH } from '../../shared/beach';
import { FOREST_SOLID } from '../../shared/beach/forest';
import { STRIDE } from '../mesh';
import { parts } from './index';

describe('the forest solid', () => {
  it('stands over every point of the drawn sheet within its boxes, at most 12 m over the highest', () => {
    const c = parts(BEACH).canopy;
    const high = FOREST_SOLID.map(() => -Infinity);
    const under: number[][] = [];
    // Each triangle's corners and middle.
    for (let i = 0; i < c.length; i += 3 * STRIDE) {
      const pts = [0, 1, 2].map(k => [0, 1, 2].map(a => c[i + k * STRIDE + a]));
      pts.push([0, 1, 2].map(a => (pts[0][a] + pts[1][a] + pts[2][a]) / 3));
      for (const [x, y, z] of pts) {
        FOREST_SOLID.forEach((b, n) => {
          if (x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2]) {
            high[n] = Math.max(high[n], y);
            if (y > b.max[1]) {
              under.push([n, x, y, z]);
            }
          }
        });
      }
    }
    expect(under).toEqual([]);
    const slack = FOREST_SOLID.map((b, n) => b.max[1] - high[n]).filter(Number.isFinite);
    expect(slack.length).toBeGreaterThan(FOREST_SOLID.length * 0.95);
    expect(Math.max(...slack)).toBeLessThan(12);
    // The tops follow the sheet: low by the line, the hills' height inland, never the old 40 m.
    const tops = FOREST_SOLID.map(b => b.max[1]);
    expect(Math.min(...tops)).toBeLessThan(8);
    expect(Math.max(...tops)).toBeLessThan(40);
  }, 60_000);
});
