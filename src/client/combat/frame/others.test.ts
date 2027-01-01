import { expect, it } from 'vitest';
import type { PlayerState } from '../../../shared/types';
import { SOUND } from '../../sfx/sounds';
import { player, setup } from '../testing';

/** The sounds of another player standing still as `o`, over a second of frames after his first one. */
const still = (o: Partial<PlayerState>, hunter = false, ninja = false) => {
  const { frame, ids } = setup(
    () => hunter,
    () => ninja,
  );
  const p = player({ id: 2, ...o });
  for (let k = 0; k < 60; k++) {
    frame(undefined, [p]);
  }
  return ids();
};

it('switches another player’s sidearm on once at most, not at each frame (the user, 2027-01-01)', () => {
  expect(still({ sided: true, ammo: -1 }, true)).not.toContain(SOUND.BOOT);
  expect(still({ sided: true, ammo: -1 }, false, true)).not.toContain(SOUND.BOOT);
});

it('hisses once as another player’s rail gun overheats, not as long as it is hot', () => {
  const { frame, ids } = setup();
  const rail = { id: 2, rail: 100, railed: true };
  frame(undefined, [player(rail)]);
  for (let k = 0; k < 60; k++) {
    frame(undefined, [player({ ...rail, hot: true })]);
  }
  expect(ids().filter(id => id === SOUND.HISS)).toHaveLength(1);
});
