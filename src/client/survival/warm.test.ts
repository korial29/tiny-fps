import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { filled } from '../render/store';
import { crySamples } from './crawler/cry';
import { kindOf } from './crawler/kin';
import { warmBrood } from './warm';

describe('survival’s warm-up', () => {
  it('builds at load what the first deaths by a crawler draw, once, and leaves no kind behind', () => {
    const play = () =>
      warmBrood(HIGHLINE).forEach(step => {
        while (step()) {}
      });
    play();
    const built = filled;
    expect(built).toBeGreaterThan(0);
    play();
    expect(filled).toBe(built);
    expect([-1, -2, -3].map(kindOf)).toEqual([0, 0, 0]);
    expect(crySamples()).toBe(crySamples());
  });
});
