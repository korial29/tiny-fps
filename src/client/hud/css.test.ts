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

  it('keeps the end screen’s title in a short view: the XP beside the table, and no cut at the top', () => {
    // At 800 × 450 the title ran out of the top (2026-12-25): the column, centred, was taller than the view.
    const short = /@media \(max-height:620px\)\{(.*?\})\}/.exec(HUD_CSS)?.[1] ?? '';
    expect(short).toContain(
      'section{display:grid;grid-template-columns:auto auto;place-content:safe center',
    );
    expect(short).toMatch(/section h6,[^{]*\{grid-column:1\/-1\}/);
  });
});
