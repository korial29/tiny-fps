// @vitest-environment jsdom
// The title screen's game-mode box: every GameMode has its own rules, and the box shows the mode
// played, not capture the flag's.
import { afterEach, describe, expect, it } from 'vitest';
import { MODES } from '../../shared/mode';
import { ESCORT_R, ESCORT_TIME, VIP_DOWNS } from '../../shared/vip/data';
import { setLook, setTold } from '../survival/look';
import { createHud } from './create';
import { TACTICS_GOAL, modeGoal } from './text';

describe('the game mode box', () => {
  afterEach(() => (setLook('ctf'), setTold()));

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

  it('tells escort’s VIP rules with its numbers', () => {
    const [abbr, name, lines] = modeGoal('escort');
    expect([abbr, name]).toEqual(['ESC', 'Escort']);
    expect(lines.join(' ')).toContain(`${ESCORT_R} m`);
    expect(lines.join(' ')).toContain(`${VIP_DOWNS} times`);
    expect(lines.join(' ')).toContain(`${ESCORT_TIME / 60} minutes`);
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

  it('gives the escape its own rules, and no character to pick', () => {
    setLook('assassination');
    setTold('escape');
    const screen = document.createElement('div');
    const hud = createHud(
      screen,
      () => {},
      () => {},
      undefined,
      undefined,
      true,
    );
    const box = screen.querySelector('aside blockquote')!;
    expect(box.querySelector('strong')!.textContent).toBe('The escape');
    expect(box.textContent).not.toMatch(/officer|[0-9] times/);
    expect(screen.querySelector<HTMLElement>('aside fieldset')!.style.display).toBe('none');
    const pause = [...screen.querySelectorAll<HTMLElement>('.pm button')];
    expect(pause.find(b => b.textContent == 'Character')!.hidden).toBe(true);
    expect(screen.querySelector<HTMLElement>('h1')!.hidden).toBe(true);
    expect(hud).toBeDefined();
  });

  it('tells tactics while their room plays capture the flag (TinyFpsOptions.goal)', () => {
    setLook('ctf');
    setTold('tactics');
    const screen = document.createElement('div');
    createHud(screen);
    const box = screen.querySelector('aside blockquote')!;
    expect(box.querySelector('abbr')!.textContent).toBe('TAC');
    expect(box.querySelector('strong')!.textContent).toBe('Tactics');
    expect([...box.querySelectorAll('span')].map(s => s.textContent)).toEqual(TACTICS_GOAL);
    // The next game without one tells the mode it plays.
    setTold();
    const next = document.createElement('div');
    createHud(next);
    expect(next.querySelector('aside blockquote strong')!.textContent).toBe('Capture the flag');
  });
});
