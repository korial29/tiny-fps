import { afterEach, describe, expect, it } from 'vitest';
import type { Vec3 } from '../mesh';
import { Verts } from '../verts';
import { KEPT } from './data/glove';
import { hand, keepHands, shaped } from './glove';

/** Draws a near hand closed `curl`, and says how many it built. */
const draw = (curl: number) => {
  const before = shaped;
  const [f, u, th]: Vec3[] = [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, -1],
  ];
  const tint = [0.1, 0.1, 0.1];
  hand(new Verts(), [0, 0, 0], f, u, th, curl, tint, 0, 0, undefined, tint, 0, true);
  return shaped - before;
};
/** Draws `n` hands never drawn before. */
let fresh = 0;
/** The curl of the `n`th of them. */
const nth = (n: number) => 0.1 + 1e-4 * n;
const others = (n: number) => {
  for (let i = 0; i < n; i++) {
    draw(nth(++fresh));
  }
};

// Some 0.4 MB each: only survival keeps more than KEPT, while it lasts (2026-12-13).
describe('the built hands kept', () => {
  afterEach(() => keepHands(0));

  it('are KEPT at most, the least used lately forgotten first', () => {
    expect(KEPT).toBe(128);
    expect(draw(0)).toBe(1);
    others(KEPT - 1);
    expect(draw(0)).toBe(0);
    // A grip easing (a new hand a frame) forgets the oldest, never the hand drawn each frame
    // (2026-12-18: forgotten all at once, every runner's hands were built again).
    for (let i = 0; i < 2 * KEPT; i++) {
      others(1);
      expect(draw(0)).toBe(0);
    }
    // Kept: drawn 0 and the last KEPT - 1 others.
    expect(draw(nth(fresh - KEPT + 1))).toBe(1);
    expect(draw(nth(fresh - KEPT + 3))).toBe(0);
  });

  it('are as many more as a mode asks for, until it is gone', () => {
    others(KEPT);
    keepHands(40);
    draw(0);
    others(KEPT - 1);
    expect(draw(0)).toBe(0);
    // Past KEPT, they go with the mode; the next ones are kept as in any other.
    keepHands(40);
    others(39);
    keepHands(0);
    others(KEPT);
    expect(draw(0)).toBe(1);
  });
});
