import { afterEach, describe, expect, it } from 'vitest';
import { STILL } from '../../../shared/physics';
import { KIND } from '../../../shared/survival/crawler/data';
import type { PlayerInfo, PlayerState } from '../../../shared/types';
import { setKin } from '../crawler/kin';
import { takenBy } from './taken';

const at = (id: number, o: Partial<PlayerState> = {}) =>
  ({ ...STILL, id, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ...o }) as PlayerState;
const rose = () => setKin([{ id: 5, kind: KIND.ZOMBIE, of: 1 } as PlayerInfo]);
const lying = at(1, { down: 100 });

describe('the body a zombie got up from', () => {
  afterEach(() => {
    takenBy(at(1), []);
    setKin([]);
  });

  it('is his until it rises, then the zombie’s, put down or gone, until he is back up', () => {
    expect(takenBy(lying, [])).toBeUndefined();
    rose();
    expect(takenBy(lying, [at(5, { rise: 100 })])).toBe(5);
    expect(takenBy(lying, [at(5, { down: 100 })])).toBe(5);
    // Unmasked by the next wave: his corpse does not come back.
    setKin([]);
    expect(takenBy(lying, [])).toBe(5);
    expect(takenBy(at(1), [])).toBeUndefined();
    expect(takenBy(lying, [])).toBeUndefined();
  });

  it('stays where he falls again while the zombie of an earlier death is up', () => {
    rose();
    expect(takenBy(lying, [at(5)])).toBeUndefined();
  });
});
