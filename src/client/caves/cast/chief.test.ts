import { afterEach, describe, expect, it } from 'vitest';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { isChief, setGuards } from '../../guards/state';
import { followChief } from './chief';

const [first, second] = CAVES_PLACES.scenes.find(s => s.kind === 'threat')!.path;
const man = (id: number, [x, y, z]: readonly number[], down = 0) =>
  ({ ...STILL, id, x, y, z, down }) as unknown as PlayerState;

describe('the chief of the guards in the fight', () => {
  const eye = followChief(CAVES_PLACES);
  afterEach(() => {
    eye.lose();
    setGuards();
  });

  it('is the one who starts where the scene leaves him, until he is gone', () => {
    setGuards([5, 6]);
    eye.see([man(5, first), man(6, second), man(7, first)]);
    expect([5, 6, 7].map(isChief)).toEqual([true, false, false]);
    // Another who walks over his place is not; he is, wherever he goes, and as he lies.
    eye.see([man(5, second), man(6, first)]);
    eye.see([man(5, second, 90), man(6, first)]);
    expect([5, 6].map(isChief)).toEqual([true, false]);
    // His id up again elsewhere is a later guard's.
    eye.see([man(5, [40, 0, 0]), man(6, first)]);
    expect([5, 6].map(isChief)).toEqual([false, false]);
  });

  it('is one again when the fight starts afresh, and none once the match is left', () => {
    setGuards([5]);
    eye.see([man(5, first)]);
    eye.see([]);
    expect(isChief(5)).toBe(false);
    eye.see([man(5, first)]);
    expect(isChief(5)).toBe(true);
    eye.lose();
    expect(isChief(5)).toBe(false);
  });
});
