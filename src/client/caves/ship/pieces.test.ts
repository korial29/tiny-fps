import { describe, expect, it } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { STRIDE } from '../../mesh';
import { expand } from '../../render/store';
import type { Pieces } from '../../render/store';
import { whole } from '../../shape/slices';
import { buildShip, loadShip, layShip, placeMoving, placeShip, storeShip } from './index';

await Promise.all([ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA].map(r => loadShip(r)));
describe('an evacuation ship in the store', () => {
  it.each([ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA])(
    'stands where its vertices would, role %i',
    role => {
      const ship = whole(buildShip(role));
      const berth = { at: [47, 35, 48] as [number, number, number], yaw: -Math.PI / 2, pitch: 0.1 };
      const motion = { ramp: 0.7, turns: 0.31, tilt: [0.2, -0.3] as const };
      const pieces: Pieces = [];
      layShip(pieces, storeShip(role, ship), berth, motion);
      const [still, lights, ...rest] = pieces;
      const drawn: number[] = [];
      for (const p of [still, ...rest, lights]) {
        expand(drawn, p);
      }
      const placed: number[] = [];
      placeShip(placed, ship, berth);
      placeMoving(placed, ship, berth, motion);
      expect(drawn.length).toBe(placed.length);
      let far = 0;
      for (let i = 0; i < placed.length; i += STRIDE) {
        for (let k = 0; k < 6; k++) {
          far = Math.max(far, Math.abs(drawn[i + k] - placed[i + k]));
        }
      }
      expect(far).toBeLessThan(1e-3);
    },
  );
});
