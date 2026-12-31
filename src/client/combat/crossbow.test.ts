import { describe, expect, it, vi } from 'vitest';
import { loosed } from './crossbow';
import { UNDER, muzzleOf } from './events';
import { VIEW } from './testing';

describe("the crossbow's own shot", () => {
  it('leaves from under the look through its scope, not from the muzzle out of sight', () => {
    const v = { ...VIEW, yaw: 0, drawn: 0 };
    const [x, y, z] = muzzleOf({ ...v, scoped: true });
    expect([x - v.cam[0], y - v.cam[1], v.cam[2] - z]).toEqual(
      UNDER.map(c => expect.closeTo(c, 6)),
    );
    expect(muzzleOf(v)[0] - v.cam[0]).toBeCloseTo(v.muzzle[0], 6);
  });

  it('flashes at the bow, and nowhere through the scope', () => {
    const [tracer, audio] = [{ flash: vi.fn() }, { play: vi.fn() }];
    loosed(tracer, audio as never, [0, 0, 0], 1);
    expect(tracer.flash).toHaveBeenCalledTimes(1);
    loosed(tracer, audio as never, [0, 0, 0], 1, undefined, false);
    expect(tracer.flash).toHaveBeenCalledTimes(1);
    expect(audio.play).toHaveBeenCalledTimes(2);
  });
});
