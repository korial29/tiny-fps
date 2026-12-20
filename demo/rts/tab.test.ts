import { describe, expect, it } from 'vitest';
import { TAKEOVER_BLINK } from './data';
import { tabState } from './tab';

const base = {
  shown: true,
  tactics: true,
  switched: false,
  status: 'up' as const,
  sinceTakeover: undefined,
  squad: 'Assault',
};

describe('the Tab button', () => {
  it('blinks until the player has switched once, naming what Tab does', () => {
    expect(tabState(base)).toEqual({
      hidden: false,
      label: '[Tab] FPS — Assault',
      blink: true,
      off: false,
      aside: false,
    });
    expect(tabState({ ...base, switched: true })).toMatchObject({ blink: false });
    expect(tabState({ ...base, tactics: false, switched: true })).toMatchObject({
      label: '[Tab] Tactics',
      blink: false,
      aside: true,
    });
  });

  it('blinks again a while after a takeover', () => {
    const s = { ...base, switched: true, squad: 'Heavy' };
    expect(tabState({ ...s, sinceTakeover: 1 })).toMatchObject({
      blink: true,
      label: 'Hero down — [Tab] takes over Heavy',
    });
    expect(tabState({ ...s, sinceTakeover: TAKEOVER_BLINK + 0.1 })).toMatchObject({
      blink: false,
      label: '[Tab] FPS — Heavy',
    });
  });

  it('is greyed with no fighter up, and hidden under the requisition', () => {
    expect(tabState({ ...base, status: 'none' })).toEqual({
      hidden: false,
      label: 'No fighter left — reinforce (R)',
      blink: false,
      off: true,
      aside: false,
    });
    expect(tabState({ ...base, status: 'dying' })).toMatchObject({ off: true, blink: false });
    expect(tabState({ ...base, shown: false }).hidden).toBe(true);
  });
});
