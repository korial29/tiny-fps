import { describe, expect, it } from 'vitest';
import { HUD_CSS } from './css';

describe('HUD_CSS', () => {
  it('keeps the hit halo on a layer of its own (the own death lagged, 2026-12-19)', () => {
    // Its opacity eases every frame after a hit and through the own death: without its own
    // layer the full-screen blurred shadow was repainted each frame and the GPU frame grew by half.
    const rule = /(?:^|\})u\{([^}]*)\}/.exec(HUD_CSS)?.[1] ?? '';
    expect(rule).toContain('box-shadow:inset');
    expect(rule).toContain('will-change:opacity');
  });
});
