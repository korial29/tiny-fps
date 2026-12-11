import { describe, expect, it } from 'vitest';
import { VEST } from './regions/chest';
import { NOTCH } from './fit';
import { front } from './chest.setup';

describe('the armour', () => {
  describe('the chest plate, moulded (the user, 2026-11-12)', () => {
    it("covers his pecs with the ninja's chest piece out to the shoulders, open down the sternum (the user, 2026-11-13; the cut, 2026-11-18)", () => {
      for (const lod of [1, 3]) {
        const at = front(0, lod, false, true);
        for (const side of [1, -1]) {
          // Over the top of the pecs, above the split, from beside the cut; and over their outer
          // edge under it, under the cut's point.
          for (let x = 0.03; x <= 0.15; x += 0.005) {
            expect(at(side * x, 1.44)).toBeDefined();
          }
          for (let x = 0; x <= 0.15; x += 0.005) {
            expect(at(side * x, 1.37)).toBeDefined();
          }
        }
        // The cut: the suit shows down the middle, from the neckline to its point.
        for (let y = 1.39; y < 1.48; y += 0.01) {
          expect(at(0, y)).toBeUndefined();
        }
      }
    });

    it("tops the ninja's vest in one block, its edge up out of the cut down the sternum, then one smooth curve into the armhole, close or near (the user, 2026-11-13; the cut, 2026-11-18)", () => {
      for (const build of [0, 1]) {
        for (const lod of [1, 3]) {
          const at = front(build, lod, false, true);
          /** The top of the chest piece at x: the first plate met going down. */
          const top = (x: number) => {
            for (let y = VEST.top[build] + 0.01; y > VEST.y; y -= 0.001) {
              if (at(x, y)) {
                return y;
              }
            }
            return 0;
          };
          // In from the side, where the plate turns away from the front.
          const tops: number[] = [];
          for (let x = 0; x < 0.12; x += 0.005) {
            tops.push(top(x));
          }
          // The cut: NOTCH.deep under the shallow neckline at the middle (hers drawn 1.6 cm
          // lower still, on her shorter trunk), its sides only up, hollow, to the top by 5 cm out.
          const point = VEST.top[build] - VEST.neck - NOTCH.deep;
          expect(tops[0]).toBeLessThan(point + 0.003);
          expect(tops[0]).toBeGreaterThan(point - (build ? 0.02 : 0.003));
          for (let i = 1; i <= 6; i++) {
            expect(tops[i]).toBeGreaterThan(tops[i - 1]);
          }
          expect(tops[3] - tops[0]).toBeLessThan((tops[6] - tops[0]) * 0.6);
          expect(tops[6]).toBeGreaterThan(Math.max(...tops) - 0.008);
          for (let i = 10; i < tops.length; i++) {
            // Only down from the neckline outward, with no cliff into the armhole: it fell 10 cm
            // in 2 there, then ran on as a shelf.
            expect(tops[i]).toBeLessThan(tops[i - 1] + 0.003);
            expect(tops[i - 1] - tops[i]).toBeLessThan(0.022);
          }
        }
      }
    });
  });
});
