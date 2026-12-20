import { afterEach, describe, expect, it, vi } from 'vitest';
import { conquestCard } from '../conquest/card';
import { playCards } from './cards';
import { CONQUEST_PATH, PATHS } from './path';

// A bare stand-in for the DOM: the cards only need elements that record what is set on them.
const fake = () => {
  const make = () => {
    const listeners: Record<string, () => void> = {};
    return {
      type: '',
      className: '',
      dataset: {} as Record<string, string>,
      innerHTML: '',
      addEventListener: (e: string, f: () => void) => (listeners[e] = f),
      click: () => listeners.click?.(),
    };
  };
  vi.stubGlobal('document', { createElement: make });
  const kids: ReturnType<typeof make>[] = [];
  const root = {
    append: (c: never) => kids.push(c),
    prepend: (c: never) => kids.unshift(c),
  } as unknown as HTMLElement;
  return { root, kids };
};

afterEach(() => vi.unstubAllGlobals());

describe('first step cards', () => {
  it('lists Conquest first, then Battle, then Multiplayer', () => {
    const { root, kids } = fake();
    const picked: string[] = [];
    playCards(root, k => picked.push(k));
    let opened = 0;
    conquestCard(root, () => opened++);
    expect(kids.map(k => k.className.includes('conquest-card'))).toEqual([true, false, false]);
    expect(kids[1].innerHTML).toContain('<strong>Battle</strong>');
    expect(kids[1].innerHTML).not.toContain('Solo');
    expect(kids[2].innerHTML).toContain('<strong>Multiplayer</strong>');
    // Each big word sits in an <i>, filled with the title gradient (no outlined stroke).
    expect(kids[0].innerHTML).toContain('<span class="pic"><i>CONQUEST</i></span>');
    expect(kids[1].innerHTML).toContain('<span class="pic"><i>BATTLE</i></span>');
    expect(kids[2].innerHTML).toContain('<span class="pic"><i>VS</i></span>');
    kids[0].click();
    kids[1].click();
    kids[2].click();
    expect(opened).toBe(1);
    expect(picked).toEqual(['solo', 'multi']);
  });
});

describe('paths', () => {
  it('goes from the first step straight to the conquest', () => {
    expect(CONQUEST_PATH).toEqual(['play', 'conquest']);
    expect(PATHS.solo).not.toContain('conquest');
  });
});
