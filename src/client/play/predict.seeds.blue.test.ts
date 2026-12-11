import { describe, expect, it } from 'vitest';
import { script, SEEDS, LAGS, race } from './predict.seeds.setup';

describe('prediction against the room', () => {
  it('agrees exactly when a tackle lands, for a blue player and many seeds', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const steps = script(seed);
      const at = [60, 200, 330, 460].filter(k => k < steps.length);
      for (const [name, lag] of LAGS) {
        const r = race(lag, steps, seed % 2, at);
        expect([r.worst, r.end, r.final, r.differing], `seed ${seed}, ${name} lag`).toEqual([
          0,
          0,
          0,
          [],
        ]);
      }
    }
  }, 60_000);
});
