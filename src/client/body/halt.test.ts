import { describe, expect, it } from 'vitest';
import { CUTS } from '../../shared/constants/blade';
import { EYE } from '../../shared/constants/core';
import { STILL } from '../../shared/physics';
import { CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { HOLD } from '../melee/constants';
import { JOINT as J } from '../rig';
import { createBody } from './create';
import { behind } from './halt';
import { STING, TAILS } from '../../shared/constants/health';
import { lashOf } from '../xeno/tail';

// The own katana hit's hold (Body.halt(); the user, 2026-12-22): the cut as drawn stands still at
// the impact for HOLD, then goes on; the host's swing counts down all the while.
const DT = 1 / 60;
const man = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  wield: true,
  blade: true,
  ...o,
});

describe('the own katana cut through a landed hit’s hold', () => {
  it('holds its hands at the strike for HOLD, then resumes', () => {
    const play = (halt: boolean) => {
      const body = createBody();
      const p = man({ cut: CUT.LEFT, swing: 0 });
      for (let i = 0; i < 30; i++) {
        body.update(p, DT);
      }
      const { ticks, strike } = CUTS[CUT.LEFT];
      const hands: number[][] = [];
      for (let k = 0; k < ticks; k++) {
        p.swing = ticks - k;
        if (halt && k == strike) {
          body.halt(HOLD[0]);
        }
        body.update(p, DT);
        hands.push(body.pose([0, EYE, 0], 0, 0)!.pos[J.HAND_R].slice());
      }
      return { hands, strike };
    };
    const { hands, strike } = play(true);
    const free = play(false).hands;
    const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const held = Math.floor(HOLD[0] * 60) - 1;
    for (let k = strike + 1; k <= strike + held; k++) {
      expect(gap(hands[k], hands[strike])).toBeLessThan(0.01);
    }
    expect(gap(free[strike + held], free[strike])).toBeGreaterThan(0.05);
    expect(gap(hands[strike + held + 5], hands[strike + held])).toBeGreaterThan(0.03);
  });
});

describe('the own tail’s lash through a landed hit’s hold', () => {
  it('stays at its strike while the lag grows with the ticks, and goes on after', () => {
    const { ticks, strike } = TAILS[STING.STAB];
    const at = (swing: number, lag: number) =>
      lashOf(behind({ cut: STING.STAB, swing, heavy: false, charge: 0, down: false }, lag));
    const hit = ticks - strike;
    const held = at(hit, 0);
    for (let k = 1; k <= Math.floor(HOLD[0] * 60); k++) {
      expect(at(hit - k, k / 60)).toEqual(held);
    }
    expect(at(hit - 6, 0)).not.toEqual(held);
  });
});
