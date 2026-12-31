import { describe, expect, it } from 'vitest';
import { build, ray } from '../world';
import type { World } from '../world';
import { settle } from './land';
import { CAVES } from './level';
import { SEALS } from './rockfall';

/** Straight west from the clearing at each height and place across the way in: how far each goes, 12 m at most. */
const through = (w: World): number[] => {
  const out: number[] = [];
  for (let z = SEALS.z[0]; z <= SEALS.z[1]; z += 0.25) {
    for (let y = 35.3; y < 43.9; y += 0.25) {
      out.push(ray(w, [67.6, y, z], [-1, 0, 0], 12));
    }
  }
  return out;
};

describe('the rock that comes down behind him', () => {
  it('shuts the whole way in, from the ground to the bridge of rock, once it has fallen', () => {
    const w = build(CAVES);
    settle(w);
    const grid = new Map([...w.grid].map(([k, l]) => [k, [...l]]));
    expect(through(w).filter(d => d === 12).length).toBeGreaterThan(200);
    w.caves!.fell = true;
    settle(w);
    expect(Math.max(...through(w))).toBeLessThan(8);
    // A new match: open again, in the order it was built.
    w.caves!.fell = false;
    settle(w);
    expect(w.grid).toEqual(grid);
  });
});
