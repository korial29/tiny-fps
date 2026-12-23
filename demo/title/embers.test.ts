import { describe, expect, it } from 'vitest';
import { emberAt } from './embers';

const all = (t: number) => Array.from({ length: 80 }, (_, i) => emberAt(i, t)).filter(e => !!e);

describe('the rain of fire', () => {
  it('keeps every ember on the picture, at any time', () => {
    for (let t = 0; t < 400; t += 3.7) {
      for (const e of all(t)) {
        expect(e.x >= 0 && e.x < 480 && e.y >= 0 && e.y < 270).toBe(true);
        expect(e.colour).toMatch(/^#/);
      }
    }
  });

  it('falls, spread over the width, with only a few flickered out', () => {
    const now = all(100);
    expect(now.length).toBeGreaterThan(50);
    expect(new Set(now.map(e => Math.floor(e.x / 120))).size).toBe(4);
    const fell = Array.from({ length: 80 }, (_, i) => [emberAt(i, 100), emberAt(i, 100.5)]).filter(
      ([a, b]) => a && b && b.y > a.y,
    );
    expect(fell.length).toBeGreaterThan(40);
  });
});
