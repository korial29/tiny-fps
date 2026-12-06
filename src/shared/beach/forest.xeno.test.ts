// The xenomorph and Landfall's forest (the user, 2026-12-06): it climbed a palm trunk, clung to the
// forest's invisible 40 m solid (a `slick` brush) and walked on its top above the trees.
import { describe, expect, it } from 'vitest';
import { Sim, toward } from '../../../test/pilot';
import { BEACH, TRUNKS, walked } from '../beach';
import { KITS } from '../kit';
import { KEY, MODE } from '../types';
import { build } from '../world';
import { EDGE } from './frame';

const world = build(BEACH);
const xeno = (): Sim => {
  const s = Sim.at(world);
  s.kit = KITS.find(k => k.xeno)!;
  return s;
};

describe('LANDFALL, the xenomorph cannot cling to slick walls', () => {
  it('stays near the ground at the foot of a palm trunk', () => {
    const [x, z] = TRUNKS[3];
    const s = xeno().put(x - 2, walked(x - 2, z), z, toward(x - 2, z, x, z));
    let top = 0;
    for (let i = 0; i < 900; i++) {
      s.step(KEY.FORWARD | KEY.SPRINT, toward(s.p.x, s.p.z, x, z));
      top = Math.max(top, s.p.y);
    }
    // It may climb the trunk to its top (9 m), never onto the 40 m solid behind it.
    expect(top).toBeLessThan(walked(x, z) + 9 + 1);
  });

  it('does not cling to the forest solid at the east edge', () => {
    const [, z] = TRUNKS[3];
    const x = EDGE.east - 3;
    const s = xeno().put(x, walked(x, z), z, toward(x, z, x + 1, z));
    for (let i = 0; i < 900; i++) {
      s.step(KEY.FORWARD | KEY.SPRINT, toward(s.p.x, s.p.z, x + 50, z));
      expect(s.p.mode).not.toBe(MODE.CLING);
      expect(s.p.y).toBeLessThan(5);
    }
  });
});
