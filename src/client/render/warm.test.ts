import { describe, expect, it } from 'vitest';
import { LIMB } from '../../shared/types';
import { parts } from '../skin/pose';
import { gash, husk } from '../skin/gash';
import { straightOf } from '../xeno/bend';
import { maskBuilt } from '../ninja/mask';
import { plate } from '../boons';
import { Verts } from '../verts';
import { through, warmSteps } from './shots';
import * as store from './store';
import type { Pieces } from './store';

describe('the load warm-up', () => {
  it('builds the xenomorph’s stumps and its straight tail, so its first kill does not stall', () => {
    const slot = (lod: number, limb: number) => parts[(lod + 8) * 8 + limb];
    expect(slot(1, LIMB.HEAD)).toBeUndefined();
    warmSteps().forEach(through);
    for (const lod of [0, 1, 3]) {
      for (let limb = LIMB.HEAD; limb <= LIMB.LEG_R; limb++) {
        const built = slot(lod, limb);
        expect(built, `lod ${lod} limb ${limb}`).toBeDefined();
        expect(gash(lod, limb)).toBe(built);
      }
      expect(husk(lod)).toBe(husk(lod));
      expect(straightOf(lod)).toBe(straightOf(lod));
    }
    // The ninja's guard at every level: built in a match frame, it stalled Landfall 130 ms (2026-12-18).
    for (const level of [0, 1, 2]) {
      expect(maskBuilt(level), `guard level ${level}`).toBe(true);
    }
  }, 60000);

  it('builds the super armour\u2019s gold shell, so the first one in view does not', () => {
    warmSteps().forEach(through);
    const filled = store.filled;
    const pieces: Pieces = [];
    plate(new Verts(), [3, 1, -2], 1.7, pieces);
    expect(pieces.length).toBeGreaterThan(0);
    expect(store.filled).toBe(filled);
  }, 60000);
});
