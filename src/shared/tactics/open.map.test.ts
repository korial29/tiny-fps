// The open map of a tactics match or no match (tactics/open.ts; the user, 2026-12-23). Before, a
// generator that gave none left the hand-made map to be played without a word: rts.html once drew
// the classic Landfall when its open one was asked.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generated, routed } from '../gen/index';
import { openOf } from '../gen/open';
import { register } from '../gen/registry';
import { createMatch, tacticsDef } from './match';
import { MAP_LOST, drawSeed, printOf, seedFrom } from './open';

afterEach(() => register(generated, routed, openOf));

describe('an open map asked', () => {
  it('is never another: without its generator, or a draw from it, there is no match', () => {
    // The chunk not in, in without the open maps, and one that draws nothing for the key.
    for (const open of [undefined, () => undefined]) {
      register(generated, routed, open);
      expect(() => tacticsDef('landfall', undefined, undefined, 1)).toThrow(MAP_LOST);
      expect(() => createMatch({ map: 'landfall', open: 1 })).toThrow(MAP_LOST);
      expect(() => drawSeed('landfall')).toThrow(MAP_LOST);
    }
  });

  it('keeps the seed asked when it draws a map, else takes one that does', () => {
    expect(drawSeed('landfall', 7)).toBe(7);
    register(generated, routed, (key, seed) => (seed === 7 ? undefined : openOf(key, seed)));
    const random = vi.fn(() => 0.25);
    expect(drawSeed('landfall', 7, random)).toBe(2 ** 29);
  });

  it('is told by whole seeds of 32 bits alone', () => {
    expect([0, 12, 2 ** 32 - 1].map(seedFrom)).toEqual([0, 12, 2 ** 32 - 1]);
    for (const v of [-1, 1.5, 2 ** 32, NaN, Infinity, '3', null, undefined, {}]) {
      expect(seedFrom(v)).toBeUndefined();
    }
  });

  it('has a print of its own, which a moved wall changes', () => {
    const def = openOf('highline', 3)!;
    const [wall, ...rest] = def.brushes;
    const moved = { ...wall, max: [wall.max[0] + 0.01, wall.max[1], wall.max[2]] as const };
    expect(printOf({ ...def })).toBe(printOf(def));
    expect(printOf({ ...def, brushes: [moved, ...rest] } as typeof def)).not.toBe(printOf(def));
    expect(printOf(openOf('highline', 4)!)).not.toBe(printOf(def));
  });
});
