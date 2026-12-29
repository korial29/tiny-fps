import { describe, expect, it } from 'vitest';
import { LEVEL } from '../../shared/caves/drowned.data';
import { CAVES } from '../../shared/caves/level';
import { TICK_HZ } from '../../shared/constants/core';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { BREATH } from '../../shared/water/breath';
import type { World } from '../../shared/world';
import { createLungs } from './lungs';

const at = (y: number, down = 0) => ({ x: 25, y, z: -45.5, mode: MODE.SWIM, down }) as PlayerState;
const [DEEP, TOP] = [at(-1), at(LEVEL - 1.1)];

const diver = () => {
  const [seen, gasps] = [[] as number[], [] as number[]];
  const lungs = createLungs({ def: CAVES } as World, { air: v => seen.push(v) }, u =>
    gasps.push(u),
  );
  const swim = (me: PlayerState, secs: number, beast = false) => {
    for (let k = 0; k < secs * 60; k++) {
      lungs.frame(me, beast, 1 / 60);
    }
    return seen.at(-1)!;
  };
  return { gasps, swim };
};

describe('the own breath under the water', () => {
  it('empties the gauge while the head is under, and fills it again at the surface', () => {
    const { gasps, swim } = diver();
    expect(swim(TOP, 5)).toBe(1);
    expect(swim(DEEP, 20)).toBeCloseTo(0.5, 2);
    expect(swim(DEEP, 60)).toBe(0);
    expect(gasps).toEqual([]);
    expect(swim(TOP, BREATH.HOLD / BREATH.BACK / TICK_HZ + 0.1)).toBe(1);
    expect(gasps).toEqual([1]);
  });

  it('gasps by the air used, once, and not for a head just wetted', () => {
    const { gasps, swim } = diver();
    swim(DEEP, 1);
    swim(TOP, 1);
    expect(gasps).toEqual([]);
    swim(DEEP, 20);
    swim(TOP, 5);
    expect(gasps).toEqual([expect.closeTo(0.5, 2)]);
  });

  it('is full for a xenomorph and after a death', () => {
    const { gasps, swim } = diver();
    expect(swim(DEEP, 60, true)).toBe(1);
    swim(DEEP, 30);
    expect(swim(at(-1, 30), 1)).toBe(1);
    expect(gasps).toEqual([]);
  });
});
