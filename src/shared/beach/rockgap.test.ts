// Landfall's rocks: a body is stopped where the rock is drawn (the user, 2026-12-11: "on passe
// souvent dedans"). Before, it went 0.5 to 5.7 m into a sand rock.
import { describe, expect, it } from 'vitest';
import { PLAYER_R } from '../constants/core';
import { rockMid } from '../moon';
import { gapAt, SLACK } from '../../../test/rockgap';
import { CRAGS, blockOf } from './rocks';
import { walked } from './ground';

describe('Landfall rocks and the boxes', () => {
  it('stops a body within PLAYER_R + SLACK of every crag surface up to its height', () => {
    const N = 48;
    for (const c of CRAGS) {
      const [x, g, z] = c.at;
      const { reach } = blockOf(c.s, c.R, c.H);
      const mid = walked(x, z) + rockMid(c.H);
      const top = mid + reach([0, 1, 0]);
      for (let y = g + 0.1; y < Math.min(top - 0.2, g + 1.8); y += 0.3) {
        for (let j = 0; j < N; j++) {
          const a = (2 * Math.PI * j) / N;
          const [ux, uz] = [Math.cos(a), Math.sin(a)];
          // The drawn radius at this height, by bisection on reach().
          const dy = y - mid;
          let [lo, hi] = [0, 2 * c.R];
          for (let k = 0; k < 20; k++) {
            const m = (lo + hi) / 2;
            const d = Math.hypot(m, dy);
            [lo, hi] = d <= reach([(m * ux) / d, dy / d, (m * uz) / d]) ? [m, hi] : [lo, m];
          }
          if (z + uz * lo > 260) {
            continue; // behind the headland's wall: no boxes there
          }
          expect(gapAt(x, z, y, ux, uz, lo), `crag ${c.s} at ${x},${z}`).toBeLessThan(
            PLAYER_R + SLACK,
          );
        }
      }
    }
  });
});
