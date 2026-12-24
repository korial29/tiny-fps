import { beforeAll, describe, expect, it } from 'vitest';
import { BELL_PAIRS, bellClearance } from './bells';
import { load } from './run';

// The user, 2026-12-24: "his right shoulder pad goes into the arm". The bells took 55 % of the arm's
// turn, so the upper arm came out up to 5 cm through them and their rims stood 14 cm off it behind. Turned whole with the arm, their inner edges stood up off the trunk.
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
    it(`keep the upper arm inside, their rims by it and their inner edges on the trunk: ${move}, ${weapon}`, () => {
      for (const build of [0, 1]) {
        for (const c of bellClearance({ role: 'marine', move, weapon, build, fps: 6 }, pairs)) {
          expect(c.least).toBeGreaterThanOrEqual(0);
          expect(c.gap).toBeLessThan(0.05);
          // The pistol's kick jolts the shoulder for a few frames.
          expect(c.edge).toBeLessThan(move == 'shoot' ? 0.026 : 0.0175);
        }
      }
    });
  }
});
