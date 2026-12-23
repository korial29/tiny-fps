// The vehicles' lasers on an open map's floor: bursts at a foe in reach and in the open, no more.
import { describe, expect, it } from 'vitest';
import { openOf } from '../../gen/open';
import { park } from '../../rover/park';
import { KEY } from '../../types';
import { build } from '../../world';
import { tacticsFor } from '../buildings/site/brushes';
import { GUNS, JEEP, PLANE } from './data';
import { createGuns } from './guns';

const w = build(tacticsFor('highline', openOf('highline', 1)!));
const still = { keys: KEY.FORWARD, yaw: 1, pitch: 0 };

describe.each([JEEP, PLANE])('the lasers of vehicle kind %i', kind => {
  const { every, burst, gap, range, spread } = GUNS[kind];
  const r = Object.assign(park(w)[0], { y: w.def.open!.ground + (kind === PLANE ? 20 : 0.9) });
  const foe = { x: r.x, y: w.def.open!.ground, z: r.z - 12, vx: 0, vz: 0 };

  it('fire in bursts, toward the foe, and leave the steering of every other tick alone', () => {
    const guns = createGuns(w, kind);
    const at: number[] = [];
    for (let t = 0; t < 2 * every + 3 * gap; t++) {
      const i = guns.fire(still, r, foe, t);
      if (i.keys & KEY.FIRE) {
        at.push(t);
        expect(i.keys & KEY.FORWARD).toBeTruthy();
        expect(Math.abs(i.yaw)).toBeLessThanOrEqual(spread + 1e-6);
      } else {
        expect(i).toBe(still);
      }
    }
    expect(at.slice(0, burst + 1)).toEqual([
      ...Array.from({ length: burst }, (_, k) => k * gap),
      (burst - 1) * gap + every,
    ]);
  });

  it('hold their fire with nobody there, out of reach, or behind a wall', () => {
    const guns = createGuns(w, kind);
    expect(guns.fire(still, r, undefined, 0)).toBe(still);
    expect(guns.fire(still, r, { ...foe, z: r.z - range - 1 }, 0)).toBe(still);
    // Under the ground: the floor is in the way.
    expect(guns.fire(still, r, { ...foe, y: foe.y - 8 }, 0)).toBe(still);
  });
});
