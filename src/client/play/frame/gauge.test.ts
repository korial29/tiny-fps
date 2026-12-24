import { describe, expect, it } from 'vitest';
import { CHARGE_TAP, CHARGE_TICKS } from '../../../shared/constants/guns';
import type { PlayerState } from '../../../shared/types';
import { HUD_CSS } from '../../hud/css';
import { gaugeOf, HALF_DRAW } from './gauge';

const man = (p: Partial<PlayerState>) => p as PlayerState;

describe("the gauge of the bow's draw", () => {
  it('fills with the draw and names its three steps', () => {
    expect(gaugeOf(man({ charge: 0 }), true)).toEqual([0]);
    expect(gaugeOf(man({ charge: CHARGE_TAP - 1 }), true)[1]).toBe(0);
    expect(gaugeOf(man({ charge: CHARGE_TAP }), true)).toEqual([HALF_DRAW, 1]);
    expect(gaugeOf(man({ charge: CHARGE_TICKS - 1 }), true)[1]).toBe(1);
    expect(gaugeOf(man({ charge: CHARGE_TICKS }), true)).toEqual([1, 2]);
  });

  it('shows for the bow alone, in the hands of a ninja standing', () => {
    const charge = CHARGE_TICKS;
    expect(gaugeOf(man({ charge }), false)).toEqual([0]);
    expect(gaugeOf(man({ charge, sided: true }), true)).toEqual([0]);
    expect(gaugeOf(man({ charge, wield: true }), true)).toEqual([0]);
    expect(gaugeOf(man({ charge, down: 30 }), true)).toEqual([0]);
    expect(gaugeOf(undefined, true)).toEqual([0]);
  });

  it('keeps the bomb throw as it was', () => {
    const [level, step] = gaugeOf(man({ charge: 999, rifled: true }), true);
    expect([level, step]).toEqual([1, undefined]);
  });

  it('has its notch where the half draw starts', () => {
    expect(HUD_CSS).toContain(`bottom:${(100 * HALF_DRAW).toFixed(1)}%`);
  });
});
