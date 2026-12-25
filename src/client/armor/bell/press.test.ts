// The laser rifle's butt against the right bell as it leaves the shoulder for the reload and comes
// back: the bell gives there, and still covers the arm.
import { beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { loadClasses } from '../../classes/kit';
import { axes, grip } from '../../gun/reload';
import { dot } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bells } from '../../pose/report/bells';
import { JOINT as J, turn } from '../../rig';
import { stance } from '../../soldier/stance';
import { reloading, toStock } from '../../soldier/stock.setup';
import { loadWeapons } from '../../weapons/kit';
import { bend } from './bend';
import { BELL } from './data';
import { bellAt } from './pose';
import { bell } from './shape';

/** As the stock's own test lets the shoulder brush it (soldier/stock.check.ts GRAZE). */
const GRAZE = 0.0015;

describe("the marine's right bell and the rifle's butt over a reload", () => {
  beforeAll(async () => {
    await loadClasses();
    await loadWeapons();
  });

  it.each<[string, Partial<PlayerState>, number]>([
    ['looking up', { pitch: 0.6 }, 0],
    ['the woman looking up', { pitch: 0.6 }, 1],
    ['level', {}, 0],
    ['running', { vz: -6 }, 0],
    ['crouched', { mode: MODE.CROUCH }, 0],
    ['the woman level', {}, 1],
    ['the woman running', { vz: -6 }, 1],
    ['the woman crouched', { mode: MODE.CROUCH }, 1],
  ])('gives as it passes, over the arm, and not in the aim: %s', (_, o, build) => {
    const read = bells(1, build, 1, true);
    const k = build ? BELL.fem : 1;
    const look = { role: ROLE.MARINE, body: build, tone: 0, hair: 0 };
    let pressed = 0;
    reloading(o, look, build, (r, frame) => {
      // Held in the cradle, or back in the shoulder: nowhere near.
      if ((frame > 14 && frame < 80) || frame > 90) {
        return;
      }
      const { s } = stance(r);
      const { t, q, e } = bellAt(s, 1, build, true);
      if (frame < 0) {
        expect(e.press).toBe(0);
      }
      pressed = Math.max(pressed, e.press!);
      const hand = s.rot[J.HAND_R];
      const [at, ax] = [grip(s.pos[J.HAND_R], hand, 3), axes(hand, 3)];
      let least = Infinity;
      for (let i = 0; i <= 40; i++) {
        for (let j = 0; j <= 24; j++) {
          const w = turn(q, bend(bell(i / 20 - 1, j / 24), [0, 1, 0], e)[0]);
          const d = [0, 1, 2].map(h => w[h] * k + t[h] - at[h]) as Vec3;
          least = Math.min(least, toStock(dot(d, ax[0]), dot(d, ax[1]), -dot(d, ax[2])));
        }
      }
      expect(least, `stock, frame ${frame}`).toBeGreaterThan(-GRAZE);
      expect(read(s).depth, `arm, frame ${frame}`).toBeGreaterThanOrEqual(0);
    });
    expect(pressed).toBeGreaterThan(0);
  });
});
