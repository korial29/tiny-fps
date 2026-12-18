import { afterEach, describe, expect, it, vi } from 'vitest';
import { FREE_MS, createPace } from './pace';
import type { Voice } from './synth';

const left = (ms: number) => ({ timeRemaining: () => ms, didTimeout: false }) as IdleDeadline;
/** A voice of `s` seconds: attack, sustain, decay at 3 to 5 (render.ts secondsOf()). */
const voice = (s: number) => [0, 0, 0, 0, s, 0] as unknown as Voice;

describe('the idle work of the sound, paced (createPace())', () => {
  afterEach(() => vi.restoreAllMocks());

  it('starts the music and an untimed layer only in an idle period with no frame due', () => {
    const p = createPace([[voice(1)]]);
    expect([p.fits(left(16)), p.fits(left(16), 0)]).toEqual([false, false]);
    expect([p.fits(left(FREE_MS)), p.fits(left(FREE_MS), 0)]).toEqual([true, true]);
  });

  it('starts a layer in a frame’s slack once its estimate fits there, twice over', () => {
    const p = createPace([[voice(1)], [voice(1)], [voice(4)]]);
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    // One voice-second took 3 ms: as long a layer needs 6 ms left, at least 10.
    p.time(0, () => (now += 3));
    expect([p.fits(left(9), 1), p.fits(left(10), 1)]).toEqual([false, true]);
    // Four seconds: 24 ms, more than a frame leaves.
    expect([p.fits(left(16), 2), p.fits(left(24), 2)]).toEqual([false, true]);
  });
});
