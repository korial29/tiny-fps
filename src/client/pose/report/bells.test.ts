import { beforeAll, describe, expect, it } from 'vitest';
import { BELL_PAIRS, bellClearance } from './bells';
import { load } from './run';

// The user, 2026-12-24: "his right shoulder pad goes into the arm". The bells took 55 % of the arm's
// turn, so the upper arm came out up to 5 cm through them and their rims stood 14 cm off it behind.
describe("the marine's shoulder bells over a move", () => {
  beforeAll(load);
  const pairs = Object.keys(BELL_PAIRS).map(k => {
    const [a, b] = k.split(':');
    return { a, b, min: 0 };
  });
  for (const [move, weapon] of [
    ['idle', 'rail'],
    ['idle', 'pistol'],
    ['sprint', 'rifle'],
    ['crouch', 'rifle'],
    ['slide', 'rifle'],
    ['climb', 'rifle'],
    ['shoot', 'pistol'],
  ]) {
    it(`keep the upper arm inside and their rims by it: ${move}, ${weapon}`, () => {
      for (const build of [0, 1]) {
        for (const c of bellClearance({ role: 'marine', move, weapon, build, fps: 6 }, pairs)) {
          expect(c.least).toBeGreaterThanOrEqual(0);
          expect(c.gap).toBeLessThan(0.065);
        }
      }
    });
  }
});
