import { describe, expect, it } from 'vitest';
import { XENO_ROT } from '../../shared/survival';
import type { PlayerState } from '../../shared/types';
import { createRot } from './rot';

const p = (id: number, down: number) => ({ id, down }) as PlayerState;

describe('survival: a fallen xenomorph rots (rot.ts)', () => {
  it('is gone XENO_ROT after it was first seen down, back once up', () => {
    const rot = createRot();
    const xeno = (id: number) => id < 10;
    rot.see([p(1, 120), p(2, 0), p(11, 120)], 1000, xeno);
    rot.see([p(1, 120), p(2, 0), p(11, 120)], 1000 + XENO_ROT * 1000, xeno);
    expect(rot.gone(1, 1000 + XENO_ROT * 1000)).toBe(false);
    rot.see([p(1, 120), p(2, 0), p(11, 120)], 1001 + XENO_ROT * 1000, xeno);
    expect(rot.gone(1, 1001 + XENO_ROT * 1000)).toBe(true);
    // Up, a fallen human and one never seen down stay.
    expect([2, 11, 7].map(id => rot.gone(id, 1e9))).toEqual([false, false, false]);
    rot.see([p(1, 0)], 2e9, xeno);
    expect(rot.gone(1, 2e9)).toBe(false);
  });
});
