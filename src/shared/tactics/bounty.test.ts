// The side behind earns points for the enemies it puts down (the user, 2026-12-25).
import { describe, expect, it } from 'vitest';
import { FULL } from '../../../test/tactics';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { bountyOf } from './bounty';
import { ALL, BEHIND_BY, KILL_BOUNTY } from './data';
import { createMatch } from './match';

type Fighter = ReturnType<Room['players']>[number];

describe('the bounty of the side behind', () => {
  it('starts BEHIND_BY seconds of majority behind, and is nothing level or ahead', () => {
    expect(KILL_BOUNTY).toBeGreaterThan(0);
    expect([0, 1].map(t => bountyOf([0, 0], t))).toEqual([0, 0]);
    expect([0, 1].map(t => bountyOf([20, 20 + BEHIND_BY - 0.1], t))).toEqual([0, 0]);
    expect([0, 1].map(t => bountyOf([20, 20 + BEHIND_BY], t))).toEqual([KILL_BOUNTY, 0]);
    expect([0, 1].map(t => bountyOf([200, 0], t))).toEqual([0, KILL_BOUNTY]);
  });

  /** A match with red `red` and blue `blue` seconds of majority: who may be hurt, and the banks. */
  const at = (red: number, blue: number) => {
    const m = createMatch({ ...FULL, seed: 1 }, () => () => {});
    m.room.wanted = () => ALL;
    m.room.fill();
    m.tactics.setupSeats([{ kind: 'ai' }, { kind: 'ai' }]);
    m.go();
    Object.assign(m.tactics.held(), [red, blue]);
    const up = (team: number) =>
      m.room
        .players()
        .filter(p => p.info.team === team && !p.state.down && m.tactics.alive(p.info.id));
    /** What `hurt` brings each bank. */
    const earned = (hurt: () => void) => {
      const before = [...m.tactics.bank()];
      hurt();
      return m.tactics.bank().map((b, t) => b - before[t]);
    };
    /** `foe`, a point from the ground, put down by `by`. */
    const kill = (foe: Fighter, by?: Fighter) => () => {
      Object.assign(foe.state, { hp: 1, armor: 0 } satisfies Partial<PlayerState>);
      expect(m.room.harm(foe, 1, by)).toBe(true);
    };
    return { m, up, earned, kill };
  };

  it('is paid to the side behind alone, once a fighter down', () => {
    const { m, up, earned, kill } = at(0, 40);
    const [red, blue] = [up(0), up(1)];
    expect(earned(() => m.room.harm(blue[0], 1, red[0]))).toEqual([0, 0]);
    expect(earned(kill(blue[0], red[0]))).toEqual([KILL_BOUNTY, 0]);
    expect(earned(kill(blue[0], red[1]))).toEqual([0, 0]);
    // Back on his feet in the same tick (a last chance's body): still one.
    Object.assign(blue[0].state, { down: 0 } satisfies Partial<PlayerState>);
    expect(earned(kill(blue[0], red[1]))).toEqual([0, 0]);
    expect(earned(kill(red[1], blue[1]))).toEqual([0, 0]);
    m.destroy();
  });

  it('is not paid for a fall, an own blast nor a teammate', () => {
    const { m, up, earned, kill } = at(0, 40);
    const [red, blue] = [up(0), up(1)];
    expect(earned(kill(blue[0]))).toEqual([0, 0]);
    expect(earned(kill(blue[1], blue[1]))).toEqual([0, 0]);
    expect(earned(kill(red[0], red[1]))).toEqual([0, 0]);
    m.destroy();
  });

  it('is not paid while the sides are level', () => {
    const { m, up, earned, kill } = at(30, 30);
    expect(earned(kill(up(1)[0], up(0)[0]))).toEqual([0, 0]);
    m.destroy();
  });
});
