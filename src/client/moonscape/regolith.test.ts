import { describe, expect, it } from 'vitest';
import { REGOLITH } from './data';
import { regolith } from './regolith';

describe("the moon ground's texture", () => {
  it('lays its tile two ways whose squares never fall in line', () => {
    const [a, b] = REGOLITH.tiles;
    for (const turn of [a.turn, b.turn, a.turn - b.turn]) {
      expect(Math.abs(turn) % 45).toBeGreaterThan(8);
      expect(45 - (Math.abs(turn) % 45)).toBeGreaterThan(7);
    }
    const ratio = Math.max(a.side, b.side) / Math.min(a.side, b.side);
    for (const simple of [1, 5 / 4, 4 / 3, 3 / 2, 2]) {
      expect(Math.abs(ratio - simple)).toBeGreaterThan(0.05);
    }
  });

  it('reads the tile inside the fade alone, twice, its slopes laid as it is', () => {
    const src = regolith();
    const [before, inside] = src.split('if(fd<1.){');
    expect(before).not.toContain('textureGrad');
    expect(inside.match(/textureGrad\(/g)).toHaveLength(2);
    expect(inside).toContain('wa*gx,wa*gy');
    expect(inside).toContain('wb*gx,wb*gy');
  });
});
