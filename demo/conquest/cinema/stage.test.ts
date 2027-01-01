// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStage } from './stage';

/** rAF by hand: each frame() runs the callbacks queued, `ms` later. */
let queue: FrameRequestCallback[] = [];
let now = 0;
const frame = (ms = 50) => {
  now += ms;
  const q = queue;
  queue = [];
  q.forEach(f => f(now));
};

beforeEach(() => {
  queue = [];
  now = 0;
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => queue.push(f));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const make = (held = false, film = false) => {
  const blip = vi.fn();
  const s = createStage(document.body, {
    caption: 'Briefing',
    scene: 'briefing',
    held: () => held,
    film,
    blip,
  });
  const next = vi.fn();
  s.next = next;
  return { s, blip, next };
};
const typed = (s: ReturnType<typeof make>['s']) =>
  [...s.root.querySelectorAll('.cine-lines p')].map(p => p.firstElementChild!.textContent);
const key = (code: string) =>
  dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }));

describe('the stage', () => {
  it('types the words with blips, the rest held in place', () => {
    const { s, blip } = make();
    s.say(['Hold the line, commander!', 'Fight.']);
    expect(s.root.dataset.scene).toBe('briefing');
    expect(s.root.querySelector('.cine-said')!.textContent).toBe(
      'Hold the line, commander! Fight.',
    );
    frame(100);
    frame(100);
    const [first] = typed(s);
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThan(25);
    expect(blip).toHaveBeenCalled();
    expect(s.typed).toBe(false);
  });

  it('shows the whole text on the first press, goes on at the second', () => {
    const { s, next } = make();
    s.say(['A long line to type.', 'And another.']);
    frame();
    s.root.querySelector<HTMLElement>('.cine-band')!.click();
    expect(typed(s)).toEqual(['A long line to type.', 'And another.']);
    expect(s.typed).toBe(true);
    expect(next).not.toHaveBeenCalled();
    s.root.click();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('does the same with Enter and Space, and a click on a button stays the button’s', () => {
    const { s, next } = make();
    s.actions.innerHTML = '<button type="button">Fight</button>';
    s.say(['Words.']);
    key('Enter');
    expect(s.typed).toBe(true);
    s.actions.querySelector('button')!.click();
    expect(next).not.toHaveBeenCalled();
    key('Space');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('goes on at the first press in the film, a double click and a held key counting once', () => {
    const { s, next } = make(false, true);
    s.say(['A long line to type.']);
    s.root.dispatchEvent(new MouseEvent('click', { detail: 1 }));
    s.root.dispatchEvent(new MouseEvent('click', { detail: 2 }));
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', repeat: true, cancelable: true }));
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('waits while held by the pause menu', () => {
    const { s, next, blip } = make(true);
    s.say(['Paused words.']);
    frame(500);
    expect(typed(s)).toEqual(['']);
    key('Enter');
    s.root.click();
    expect(s.typed).toBe(false);
    expect(next).not.toHaveBeenCalled();
    expect(blip).not.toHaveBeenCalled();
  });

  it('leaves nothing behind once destroyed', () => {
    const { s, next } = make();
    const stop = vi.fn();
    s.own(stop);
    s.say(['Gone.']);
    s.destroy();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.cine')).toBeNull();
    key('Enter');
    key('Enter');
    expect(next).not.toHaveBeenCalled();
  });
});
