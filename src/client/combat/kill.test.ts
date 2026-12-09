import { describe, expect, it, vi } from 'vitest';
import { FRAG } from '../../shared/protocol/text';
import { SOUND } from '../sfx/sounds';
import { GUN_STOP } from './constants';
import { gunKill, killFeedback } from './kill';

describe('own gun kill', () => {
  it('is a gun frag of the own player on another', () => {
    for (const how of [FRAG.GUN, FRAG.RAIL, FRAG.FLAK, FRAG.ROCKET]) {
      expect(gunKill(1, 2, how, 1)).toBe(true);
    }
    // Someone else's kill, his own fall, or a blade's, a fist's, a claw's: not the gun's.
    expect(gunKill(3, 2, FRAG.GUN, 1)).toBe(false);
    expect(gunKill(1, 1, FRAG.ROCKET, 1)).toBe(false);
    for (const how of [FRAG.BLADE, FRAG.FIST, FRAG.CLAW, FRAG.GLORY, FRAG.VEHICLE]) {
      expect(gunKill(1, 2, how, 1)).toBe(false);
    }
  });

  it('shows the kill marker and plays the kill sound, only for a gun kill', () => {
    const hud = { hit: vi.fn() };
    const audio = { play: vi.fn() };
    const stop = vi.fn();
    expect(killFeedback(hud, audio, { by: 1, who: 2, how: FRAG.FLAK }, 1, stop)).toBe(true);
    // The hit-stop is the drawn clock's only, 40 to 70 ms.
    expect(stop).toHaveBeenCalledWith(GUN_STOP);
    expect(GUN_STOP).toBeGreaterThanOrEqual(0.04);
    expect(GUN_STOP).toBeLessThanOrEqual(0.07);
    expect(hud.hit).toHaveBeenCalledWith(true);
    expect(audio.play).toHaveBeenCalledWith(SOUND.KILL);
    hud.hit.mockClear();
    audio.play.mockClear();
    stop.mockClear();
    expect(killFeedback(hud, audio, { by: 1, who: 2, how: FRAG.BLADE }, 1, stop)).toBe(false);
    expect(stop).not.toHaveBeenCalled();
    expect(hud.hit).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
  });
});
