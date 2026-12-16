import { describe, expect, it } from 'vitest';
import { FACTION_COLOURS, FACTIONS, NEUTRAL } from '../../../src/client/conquest/data';
import { TINT } from './data';
import { rgb, tintAt } from './tint';

const block = (owner: number, depth: number) =>
  Array.from({ length: 16 }, (_, k) => tintAt(owner, depth, k % 4, k >> 2));

describe('conquest map tint', () => {
  it('leaves a neutral territory bare but for its dark border line', () => {
    expect(tintAt(NEUTRAL, 0, 3, 4)).toEqual([...rgb(TINT.outline), TINT.neutralLine]);
    expect(block(NEUTRAL, 1).every(c => c === undefined)).toBe(true);
    expect(block(NEUTRAL, 20).every(c => c === undefined)).toBe(true);
  });

  it("draws an owned territory's border in its owner's colour, its shade inside", () => {
    for (const f of FACTIONS) {
      expect(tintAt(f, 0, 0, 0)).toEqual([...rgb(FACTION_COLOURS[f].main), 255]);
      expect(tintAt(f, 1, 0, 0)).toEqual([...rgb(FACTION_COLOURS[f].dark), TINT.shade]);
    }
  });

  it('washes it in its owner colour, dithered, denser along the border than inside', () => {
    for (const f of FACTIONS) {
      const main = rgb(FACTION_COLOURS[f].main);
      const mean = (depth: number) => {
        const b = block(f, depth);
        b.forEach(c => expect(c!.slice(0, 3)).toEqual(main));
        expect(new Set(b.map(c => c![3])).size).toBe(2);
        return b.reduce((s, c) => s + c![3], 0) / 16;
      };
      expect(mean(2)).toBeGreaterThan(mean(TINT.band + 4));
    }
    const mains = FACTIONS.map(f => tintAt(f, 3, 0, 0)!.slice(0, 3).join());
    expect(new Set(mains).size).toBe(3);
  });
});
