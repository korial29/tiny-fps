import { describe, expect, it } from 'vitest';
import { JOINT as J, REST } from '../rig';
import { abdomen } from './abdomen';

// The chest joint's rest height up the trunk, as ribs() in body.ts takes it.
const CHEST_Y = REST[J.PELVIS][1] + REST[J.SPINE][1] + REST[J.CHEST][1];

describe('the xeno abdomen after human anatomy', () => {
  it('rises the costal margin from the flanks to the xiphoid in an inverted V', () => {
    for (const lod of [0, 1, 2, 3]) {
      const [left, right] = abdomen(CHEST_Y, lod);
      for (const [pts] of [left, right]) {
        // From the flank to the middle: the apex is above the flank end.
        expect(pts[pts.length - 1][1]).toBeGreaterThan(pts[0][1] + 0.1);
        expect(Math.abs(pts[0][0])).toBeGreaterThan(Math.abs(pts[pts.length - 1][0]));
      }
    }
  });
});
