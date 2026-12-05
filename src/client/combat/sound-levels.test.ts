import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { createTracer } from '../beams';
import { basis } from '../mesh';
import { blast } from './flak';
import { createCues } from './cues';
import { WORLD, player } from './testing';

describe('the levels of the loud sounds', () => {
  it('play the flak shot with no dB added over its own', () => {
    for (const buck of [false, true]) {
      const audio = { play: vi.fn() };
      const flak = { ...createTracer().flak, fire: vi.fn() };
      blast({ flak }, audio, [0, 1, 0], basis(0, 0), buck, 1, true);
      expect(audio.play).toHaveBeenCalledTimes(1);
      expect(audio.play).toHaveBeenCalledWith(buck ? SOUND.FLAK_BUCK : SOUND.FLAK_SHOT, undefined);
    }
  });

  it('play the rail ring’s two sounds at their dB, heard far or own', () => {
    const audio = { play: vi.fn() };
    const cues = createCues(
      WORLD,
      audio,
      { flash: vi.fn(), laser: vi.fn(), tesla: vi.fn() },
      { fire: vi.fn() },
      () => 1,
      () => undefined,
      () => false,
      () => false,
      () => undefined,
    );
    cues.discharge(player(), [3, 1, 0]);
    cues.discharge(player());
    const db = audio.play.mock.calls.map(c => [c[0], c[2]]);
    expect(db).toEqual([
      [SOUND.ZAP, 0],
      [SOUND.BLAST, -4.4],
      [SOUND.ZAP, -1.9],
      [SOUND.BLAST, -6.9],
    ]);
  });
});
