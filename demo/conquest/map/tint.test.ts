import { describe, expect, it } from 'vitest';
import { FACTION_COLOURS, FACTIONS, NEUTRAL } from '../../../src/client/conquest/data';
import { TINT } from './data';
import { rgb, tintAt } from './tint';

const block = (owner: number, depth: number) =>
  Array.from({ length: 16 }, (_, k) => tintAt(owner, depth, k % 4, k >> 2));

describe('conquest map tint', () => {
  it('leaves a neutral territory bare inside a grey dashed line', () => {
    const line = Array.from({ length: 12 }, (_, x) => tintAt(NEUTRAL, 0, x, 0));
    expect(line).toContainEqual([...rgb(TINT.neutral), TINT.neutralLine]);
    expect(line).toContainEqual([...rgb(TINT.outline), TINT.neutralGap]);
    expect(block(NEUTRAL, 1).every(c => c === undefined)).toBe(true);
    expect(block(NEUTRAL, 20).every(c => c === undefined)).toBe(true);
  });

  it("draws an owned territory's border in its owner's colour, its shade inside", () => {
    for (const f of FACTIONS) {
      for (let d = 0; d < TINT.border; d++) {
        expect(tintAt(f, d, 0, 0)).toEqual([...rgb(FACTION_COLOURS[f].main), 255]);
      }
      expect(tintAt(f, TINT.border, 0, 0)).toEqual([...rgb(FACTION_COLOURS[f].dark), TINT.shade]);
    }
  });

  it('washes all of it in its owner colour, dithered, a third to a half over the art', () => {
    for (const f of FACTIONS) {
      const main = rgb(FACTION_COLOURS[f].main);
      const mean = (depth: number) => {
        const b = block(f, depth);
        b.forEach(c => expect(c!.slice(0, 3)).toEqual(main));
        expect(new Set(b.map(c => c![3])).size).toBe(2);
        return b.reduce((s, c) => s + c![3], 0) / 16;
      };
      const inside = mean(TINT.band + 4);
      expect(mean(TINT.border + 1)).toBeGreaterThanOrEqual(inside);
      expect(inside / 255).toBeGreaterThan(0.33);
      expect(inside / 255).toBeLessThan(0.5);
    }
    const mains = FACTIONS.map(f => tintAt(f, 3, 0, 0)!.slice(0, 3).join());
    expect(new Set(mains).size).toBe(3);
  });
});
