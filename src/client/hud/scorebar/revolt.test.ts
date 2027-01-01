// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IDLE } from '../../../../test/teams';
import { setLook } from '../../survival/look';
import { createHud } from '../create';

/** Three relays and the gate, those of `open` down. */
const revolt = (...open: number[]) => ({
  lives: 3,
  weak: [0, 1, 2, 3].map(k => ({ blows: 0, open: open.includes(k) })),
});

describe('an uprising’s lamps', () => {
  beforeEach(() => setLook('assassination'));
  afterEach(() => setLook('ctf'));
  const start = () => {
    const screen = document.createElement('div');
    const hud = createHud(screen);
    return {
      screen,
      tell: (m: object) => hud.match({ ...IDLE, ...m }, () => ''),
      lit: () => [...screen.querySelectorAll('.rl i')].map(el => el.classList.contains('on')),
      crown: () => screen.querySelector('.rl svg')!.classList.contains('on'),
    };
  };

  it('go out each with its own relay, and the crown lights with the gate', () => {
    const { tell, lit, crown } = start();
    tell({ revolt: revolt() });
    expect([lit(), crown()]).toEqual([[true, true, true], false]);
    tell({ revolt: revolt(1) });
    expect([lit(), crown()]).toEqual([[true, false, true], false]);
    tell({ revolt: revolt(0, 1, 2) });
    expect([lit(), crown()]).toEqual([[false, false, false], false]);
    tell({ revolt: revolt(0, 1, 2, 3) });
    expect(crown()).toBe(true);
    // A new match.
    tell({ revolt: revolt() });
    expect([lit(), crown()]).toEqual([[true, true, true], false]);
  });

  it('take the frags’ place in an uprising alone, without a word', () => {
    const { screen, tell } = start();
    tell({});
    expect([screen.querySelector('.rl'), screen.classList.contains('rv')]).toEqual([null, false]);
    tell({ revolt: revolt() });
    expect(screen.classList.contains('rv')).toBe(true);
    expect([...screen.querySelectorAll('.rl :not(style)')].map(el => el.textContent).join('')).toBe(
      '',
    );
    tell({});
    expect(screen.querySelector<HTMLElement>('.rl')!.hidden).toBe(true);
    expect(screen.classList.contains('rv')).toBe(false);
  });
});
