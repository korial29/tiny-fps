import { expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { fended } from './fend';

it('snaps the blade of who guards to its block and rings where he stands, the own one in the ears', () => {
  const to = { audio: { play: vi.fn() }, body: { parried: vi.fn() }, rd: { parried: vi.fn() } };
  fended({ t: 'fend', by: 1, who: 2 }, 1, [1, 2, 3], to);
  expect(to.rd.parried).toHaveBeenCalledWith(2, expect.any(Number), 'block');
  expect(to.body.parried).not.toHaveBeenCalled();
  expect(to.audio.play.mock.lastCall!.slice(0, 2)).toEqual([SOUND.KATANA_BLOCK_A, [1, 2, 3]]);
  // The next block is the other take.
  fended({ t: 'fend', by: 1, who: 2 }, 1, [1, 2, 3], to);
  expect(to.audio.play.mock.lastCall![0]).toBe(SOUND.KATANA_BLOCK_B);
  fended({ t: 'fend', by: 2, who: 1, parry: true }, 1, undefined, to);
  expect(to.body.parried.mock.calls).toEqual([['parry']]);
  expect(to.audio.play.mock.lastCall!.slice(0, 2)).toEqual([SOUND.KATANA_PARRIED, undefined]);
});
