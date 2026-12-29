// The rifle's stock against the plates of a guard and of their chief as they aim. Over a reload it goes 3 cm into the
// lames of the arm, whatever their size: the marine's bare sleeve clears it by 7 mm, and the move is made for him.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { loadCavesKit } from '../caves/kit';
import { load } from '../pose/report/run';
import { gaps, reloading } from '../soldier/stock.setup';
import type { Gaps } from '../soldier/stock.setup';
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
    let aim: Gaps = {};
    reloading({}, { role: 0, body: 0 }, 0, (r, frame) => {
      aim = frame < 0 ? gaps(r) : aim;
    });
    for (const part of ['shoulder and upper arm', 'chest', 'head']) {
      // gaps() leaves out a part over a centimetre off.
      expect(aim[part] ?? Infinity, part).toBeGreaterThan(0);
    }
  },
  60000,
);
