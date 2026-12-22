import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { CHITIN_X } from '../xeno/data/common';
import { GUARD_FAN } from '../xeno/swipe/data';
import { ownClaws } from './claws';
import { hands } from './hands';

describe('the xeno’s own hands, blended from a few built ones', () => {
  it('are the hands built at that curl, to under 2 mm, at both fans', () => {
    const s = solve(rest([0, 0, 0], 0, 1));
    for (const curl of [0.05, 0.2, 0.33, 0.6]) {
      for (const splay of [0, 1]) {
        const [a, b]: number[][] = [[], []];
        ownClaws(
          a,
          s,
          [curl, curl],
          [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
          ],
          splay,
        );
        const spread = 1 + (GUARD_FAN - 1) * splay;
        hands(b, s, 0, [curl, curl], CHITIN_X, CHITIN_X, { claws: true, spread });
        expect(a.length).toBe(b.length);
        let [far, dye] = [0, 0];
        for (let v = 0; v < a.length; v += STRIDE) {
          far = Math.max(far, Math.hypot(a[v] - b[v], a[v + 1] - b[v + 1], a[v + 2] - b[v + 2]));
          for (let k = 6; k < STRIDE; k++) {
            dye = Math.max(dye, Math.abs(a[v + k] - b[v + k]));
          }
        }
        expect(far).toBeLessThan(0.002);
        expect(dye).toBeLessThan(1e-6);
      }
    }
  });
});
