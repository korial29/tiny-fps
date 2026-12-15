import { describe, expect, it } from 'vitest';
import { CHARGE_TAP } from '../../../shared/constants/guns';
import type { Vec3 } from '../../mesh';
import type { CombatState } from '../state';
import { player } from '../testing';
import { ownHot } from './shots';

const hotOf = (ninja: boolean) => {
  const s = { ninja: () => ninja, beast: () => false } as unknown as CombatState;
  const hot: { p: Vec3; k: number }[] = [];
  ownHot(s, [0, 1, 0], player({ charge: CHARGE_TAP + 5 }), hot);
  return hot;
};

describe('the own muzzle’s charge glow', () => {
  it('lights for a marine charging the pistol', () => {
    expect(hotOf(false)).toHaveLength(1);
  });

  it('stays dark for a ninja drawing the bow (the user, 2026-12-15)', () => {
    expect(hotOf(true)).toHaveLength(0);
  });
});
