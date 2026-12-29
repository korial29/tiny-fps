// The rifle's stock against the plates of a guard and of their chief, in the aim and over a reload.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { loadCavesKit } from '../caves/kit';
import { load } from '../pose/report/run';
import { gaps, reloading } from '../soldier/stock.setup';
import { setChief, setGuards } from './state';

beforeAll(async () => {
  await load();
  await loadCavesKit();
  setGuards([1]);
}, 60000);
afterAll(() => {
  setGuards();
  setChief(1, false);
});

it.each(['guard', 'chief'])(
  'the pauldron, the breastplate and the helmet of the %s stay off it',
  who => {
    setChief(1, who === 'chief');
    const least: Record<string, number> = {};
    reloading({}, { role: 0, body: 0 }, 0, (r, frame) => {
      if (frame % 8 === 0 || frame < 0) {
        for (const [part, gap] of Object.entries(gaps(r))) {
          least[part] = Math.min(least[part] ?? Infinity, gap);
        }
      }
    });
    if (process.env.CLEAR) {
      console.log('STOCK', who, JSON.stringify(least));
    }
    for (const part of ['shoulder and upper arm', 'chest', 'head']) {
      expect(least[part] ?? Infinity, part).toBeGreaterThan(0);
    }
  },
  60000,
);
