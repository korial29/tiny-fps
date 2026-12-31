import { describe, expect, it } from 'vitest';
import { WAVE_TICKS } from '../../shared/assault';
import { IDLE, freshLane } from '../../shared/assault/lanes';
import type { AssaultState, PlayerState } from '../../shared/types';
import { dueOf } from './due';

const lane = (start: number, off: number) => ({ start, off, was: 0 });
/** A snapshot at tick `t` with `down` attackers and one defender down. */
const snap = (t: number, lanes: AssaultState['lanes'], down: number, owed = false) => ({
  assault: { t, lanes, owed, attack: 0 } as unknown as AssaultState,
  players: Array.from({ length: down + 1 }, (_, id) => ({ id, down: 5 }) as unknown as PlayerState),
});
const next = (s: ReturnType<typeof snap>, down: number) =>
  dueOf(s, id => (id < down ? 0 : 1)).map(l => l.next);

describe('the landing barges to come', () => {
  it('are none while no attacker is down, whoever else is', () => {
    expect(next(snap(700, [freshLane(), freshLane(), freshLane()], 0), 0)).toEqual(
      Array(3).fill(undefined),
    );
  });

  it('are as many as the dead fill, on the lanes free the longest, at the next wave', () => {
    const lanes = [lane(0, 564), lane(IDLE, 0), lane(WAVE_TICKS, 0)];
    const at = 2 * WAVE_TICKS;
    expect(next(snap(700, lanes, 1), 1)).toEqual([undefined, at, undefined]);
    expect(next(snap(701, lanes, 5), 5)).toEqual([at, at, undefined]);
  });

  it('do not change lanes as another is freed before the wave', () => {
    const before = [lane(WAVE_TICKS, 0), lane(0, 564), lane(0, 570)];
    const after = [lane(WAVE_TICKS, 1170), ...before.slice(1)];
    expect(next(snap(900, before, 1), 1)).toEqual(next(snap(1171, after, 1), 1));
  });

  it('are not told while a wave is owed the next lane freed', () => {
    expect(next(snap(700, [lane(0, 564)], 1, true), 1)).toEqual([undefined]);
  });
});
