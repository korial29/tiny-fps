// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createPause } from './pause';

const button = (el: HTMLElement, key: string) =>
  el.querySelector<HTMLButtonElement>(`[data-${key}]`)!;

describe('the pause menu', () => {
  it('opens on Escape, focused on Resume, and gives the focus back on Resume', () => {
    const quit = vi.fn();
    const p = createPause({ quit });
    const go = document.createElement('button');
    document.body.append(go, p.el);
    go.focus();
    expect(p.open).toBe(false);
    p.toggle();
    expect(p.open).toBe(true);
    expect(document.activeElement).toBe(button(p.el, 'resume'));
    button(p.el, 'resume').click();
    expect(p.open).toBe(false);
    expect(document.activeElement).toBe(go);
    expect(quit).not.toHaveBeenCalled();
  });

  it('closes on Escape again', () => {
    const p = createPause({ quit: () => {} });
    document.body.append(p.el);
    p.toggle();
    p.toggle();
    expect(p.open).toBe(false);
  });

  it('quits to the title once, and closes', () => {
    const quit = vi.fn();
    const p = createPause({ quit });
    document.body.append(p.el);
    p.show();
    button(p.el, 'quit').click();
    expect(quit).toHaveBeenCalledTimes(1);
    expect(p.open).toBe(false);
  });
});
