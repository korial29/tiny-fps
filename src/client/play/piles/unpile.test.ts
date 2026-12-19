// The name tags unpiled (piles/unpile.ts): the regression of the Dictator's first screenshot, where
// "Guard 3" and "The Dictator" were drawn over each other far away.
import { describe, expect, it } from 'vitest';
import { STACK_MAX, TAG_GAP } from './data';
import { unpile } from './unpile';
import type { Placed } from './unpile';

const tag = (id: number, x: number, y: number, over: Partial<Placed> = {}): Placed => ({
  id,
  x,
  y,
  w: 80,
  h: 16,
  rank: 0,
  far: 50,
  ...over,
});

describe('unpiled name tags', () => {
  it('leaves tags apart where they are', () => {
    expect(unpile([tag(1, 100, 100), tag(2, 300, 100)])).toEqual(
      new Map([
        [1, 0],
        [2, 0],
      ]),
    );
  });

  it('keeps the Dictator’s tag in place and lifts the guard’s over it', () => {
    const got = unpile([tag(1, 640, 350, { far: 90 }), tag(2, 660, 352, { rank: 2, far: 95 })]);
    expect(got.get(2)).toBe(0);
    expect(got.get(1)).toBe(16 + TAG_GAP);
  });

  it('places the nearer first among equals, and hides a tag past STACK_MAX', () => {
    const pile = Array.from({ length: STACK_MAX + 2 }, (_, k) => tag(k, 640, 350, { far: 10 + k }));
    const got = unpile(pile);
    expect(pile.map(t => got.get(t.id))).toEqual([
      ...Array.from({ length: STACK_MAX + 1 }, (_, k) => (16 + TAG_GAP) * k),
      null,
    ]);
  });

  it('moves no tag of no size, as one not measured yet', () => {
    expect(unpile([tag(1, 0, 0), tag(2, 0, 0, { w: 0 })]).get(2)).toBe(0);
  });
});
