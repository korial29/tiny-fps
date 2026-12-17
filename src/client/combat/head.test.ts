import { describe, expect, it, vi } from 'vitest';
import { SOUND } from '../sfx/sounds';
import { headFeedback } from './head';

describe('own headshot', () => {
  it('shows the headshot’s marker and plays its sound', () => {
    const hud = { hit: vi.fn() };
    const audio = { play: vi.fn() };
    headFeedback(hud, audio);
    expect(hud.hit).toHaveBeenCalledWith(false, true);
    expect(audio.play).toHaveBeenCalledWith(SOUND.HEAD_HIT);
  });
});
