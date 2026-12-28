import { describe, expect, it } from 'vitest';
import { ceiling as world } from '../../../../test/ceiling';
import { KITS, ROLE } from '../../kit';
import type { Kit } from '../../kit';
import { spawn } from '../../physics';
import { HANG } from '../../physics/ceiling';
import { overhead } from '../../physics/state';
import { CLIMB } from './data';
import { goOn, trialOf } from './ways';

const BROOD: Kit = { ...KITS[ROLE.XENO], ceiling: HANG };
const at = (x: number) => ({ ...spawn(1, world, 0, 0, BROOD), x, y: 0, z: 0 });

describe('the caves’ brood: a way up played ahead', () => {
  it('takes CLIMB.STEPS steps a tick, never a whole climb in one (a tick of 10 ms on the caves’ map)', () => {
    const p = at(0);
    const trial = trialOf(world, p, -Math.PI / 2)!;
    let up: boolean | undefined;
    let ticks = 0;
    while (up === undefined) {
      const { k } = trial;
      up = goOn(world, trial, BROOD);
      ticks++;
      expect(trial.k - k).toBeLessThanOrEqual(CLIMB.STEPS);
    }
    expect(up).toBe(true);
    expect(ticks).toBeGreaterThan(2);
    expect(overhead(trial.q)).toBe(true);
    // The wall's foot, for the bot that went on meanwhile; the bot itself is not moved.
    expect(trial.foot![0]).toBeGreaterThan(1.3);
    expect([p.x, p.y]).toEqual([0, 0]);
  });

  it('has none without a wall within reach, and gives up at CLIMB.TICKS', () => {
    expect(trialOf(world, at(-12), Math.PI / 2)).toBeUndefined();
    const trial = trialOf(world, at(0), -Math.PI / 2)!;
    trial.k = CLIMB.TICKS;
    expect(goOn(world, trial, BROOD)).toBe(false);
  });
});
