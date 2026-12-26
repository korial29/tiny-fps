import { afterEach, describe, expect, it } from 'vitest';
import { DRAFT } from '../../shared/boss/kaze/data';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { loft } from '../kaze/state';
import { borneOn } from './borne';
import type { State } from './state';

describe('carried by an updraft', () => {
  afterEach(() => loft([]));
  const after = (x: number, over: object = {}, from = 0) => {
    const me = { borne: from, fresh: false } as State;
    const p = { ...STILL, x, y: 3, z: 0, mode: MODE.AIR, ...over } as PlayerState;
    for (let i = 0; i < 90; i++) {
      borneOn(me, p, 1 / 60);
    }
    return me.borne;
  };
  it('takes the one in the column, and leaves every other flight alone', () => {
    expect(after(0)).toBe(0);
    loft([{ x: 0, z: 0, t: DRAFT.wind }]);
    expect(after(0)).toBeGreaterThan(0.95);
    // A jump beside it.
    expect(after(DRAFT.r + 1)).toBe(0);
    // Let down beside it.
    expect(after(DRAFT.r + 1, {}, 1)).toBeGreaterThan(0.95);
    expect(after(0, { mode: MODE.GROUND }, 1)).toBeLessThan(0.01);
    // Only told yet.
    loft([{ x: 0, z: 0, t: 0 }]);
    expect(after(0)).toBe(0);
  });
});
