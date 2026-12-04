import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../shared/types';
import { victims } from './victims';

const player = (id: number, extra: Partial<PlayerState> = {}) =>
  ({ id, x: id, y: 0, z: 0, down: false, slow: 0, ...extra }) as PlayerState;

describe('victims', () => {
  it('picks the player a bolt holds and the one the ring slows, not an untouched one', () => {
    const list = victims([player(1), player(2), player(3, { slow: 90 })], [{ on: 2, k: 1 }]);
    expect(list.map(v => v.id).sort()).toEqual([2, 3]);
  });

  it('leaves out a player who is down', () => {
    expect(victims([player(1, { slow: 90, down: true })], [])).toEqual([]);
  });
});
