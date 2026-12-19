// @vitest-environment jsdom
// The title screen's game-mode box: every GameMode has its own rules, and the box shows the mode
// played, not capture the flag's.
import { afterEach, describe, expect, it } from 'vitest';
import { MODES } from '../../shared/mode';
import { setLook } from '../survival/look';
import { createHud } from './create';
import { modeGoal } from './text';

describe('the game mode box', () => {
  afterEach(() => setLook('ctf'));

  it('gives every mode its own name and rules, apart from the others', () => {
    const boxes = MODES.map(m => modeGoal(m));
    for (const [abbr, name, lines] of boxes) {
      expect(abbr && name).toBeTruthy();
      expect(lines.length).toBeGreaterThan(1);
      expect(lines.length).toBeLessThanOrEqual(4);
    }
    expect(new Set(boxes.map(b => b[1])).size).toBe(MODES.length);
    expect(new Set(boxes.map(b => b[2].join())).size).toBe(MODES.length);
  });

  it.each(MODES.map(m => [m]))('shows the rules of %s on the title screen', mode => {
    setLook(mode);
    const screen = document.createElement('div');
    createHud(screen);
    const box = screen.querySelector('aside blockquote')!;
    const [abbr, name, lines] = modeGoal(mode);
    expect(box.querySelector('abbr')!.textContent).toBe(abbr);
    expect(box.querySelector('strong')!.textContent).toBe(name);
    expect([...box.querySelectorAll('span')].map(s => s.textContent)).toEqual(lines);
  });
});
