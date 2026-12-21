import { describe, expect, it } from 'vitest';
import { opens, skips } from './index';

const press = (key: string, held = {}) =>
  opens({ key, ctrlKey: false, metaKey: false, altKey: false, ...held });

describe('the opening screen', () => {
  it('stays out of the way of a link that names the player, the game or a conquest screen', () => {
    for (const link of ['name=Neo', 'game=survival', 'mode=server&url=ws://x', 'conquest=map']) {
      expect(skips(new URLSearchParams(link))).toBe(true);
    }
    expect(skips(new URLSearchParams(''))).toBe(false);
    expect(skips(new URLSearchParams('server=ws://x'))).toBe(false);
  });

  it('opens the menu on any key but the modifiers, Tab and the shortcuts', () => {
    for (const key of ['Enter', ' ', 'a', 'Escape', 'ArrowUp']) {
      expect(press(key)).toBe(true);
    }
    for (const key of ['Shift', 'Meta', 'Tab', 'F5']) {
      expect(press(key)).toBe(false);
    }
    expect(press('r', { metaKey: true })).toBe(false);
  });
});
