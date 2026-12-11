import { describe, expect, it } from 'vitest';
import { REGIONS } from './regions/table';
import { GLOSS, STRIDE } from '../mesh';
import { draw } from './armor.setup';
import { front } from './chest.setup';

describe('the armour', () => {
  describe('the chest plate, moulded (the user, 2026-11-12)', () => {
    it("has no breach by the armpits, over the rim of the arm's hole in the trunk's skin (the user, 2026-11-13)", () => {
      for (const build of [0, 1]) {
        for (const lod of [1, 3]) {
          const [, v] = draw(lod, build);
          // The plate between the trunk's last two rows (1.394 and 1.41 m), in from its corners:
          // none of it turned in, as the rim's normals are, and all of it before the chest.
          let seen = 0;
          for (let i = 0; i < v.length; i += STRIDE) {
            const [x, y, z] = [Math.abs(v[i]), v[i + 1], v[i + 2]];
            if (v[i + 8] == GLOSS && x > 0.05 && x < 0.13 && y > 1.39 && y < 1.415 && z < -0.05) {
              seen++;
              expect(v[i + 5]).toBeLessThan(0);
              expect(z).toBeLessThan(-0.1);
            }
          }
          expect(seen).toBeGreaterThan(10);
        }
      }
    });

    it('is not pierced under the armpits, where the shoulders stand out of the trunk', () => {
      for (const build of [0, 1]) {
        for (const lod of [1, 3]) {
          const [plate, bare] = [front(build, lod), front(build, lod, true)];
          // Off the plate's top line by the armpit (ARMPIT), where the bare shoulder over its
          // edge is the skin met.
          for (let y = 1.302; y < 1.42; y += 0.005) {
            for (let x = 0.08; x < 0.16; x += 0.005) {
              for (const k of [1, -1]) {
                const [p, q] = [plate(k * x, y), bare(k * x, y)];
                // In the armhole the plate met is the biceps', on the arm behind the chest's
                // front: never more than 0.063 deep. And off the top line means plate 6 mm up
                // too: on the wider chest (2026-11-18) the line's outer end came onto a point
                // looked at, the shoulder's skin 1 mm over its tip.
                if (p && q && p[0] > 0.063 && (plate(k * x, y + 0.006)?.[0] ?? 0) > 0.063) {
                  expect(p[0]).toBeGreaterThan(q[0]);
                }
              }
            }
          }
        }
      }
    });

    it('falls into the armhole in one curve, with no step (the user, 2026-11-17)', () => {
      // It fell 7.5 cm in 7 degrees, then a ledge, then 4.5 cm more: a block and a step with walls.
      const high = (a: number) => REGIONS[0].high!(a, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      let last = Infinity;
      // To 60 degrees: past it the corner with the plate's side is rounded, met upright.
      for (let a = 30; a <= 60; a += 0.5) {
        const fall = high(a) - high(a + 0.5);
        expect(fall).toBeLessThan(0.004);
        if (a > 45 && a < 62) {
          // Falling all the way down, no shelf on the way.
          expect(fall).toBeGreaterThan(0.0005);
        }
        last = Math.min(last, high(a));
      }
      expect(last).toBeLessThan(1.35);
    });
  });
});
