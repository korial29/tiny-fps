// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { XP_RANKS } from '../../../shared/rank/data';
import { MENU_SHOT } from '../lobby';
import { ICON, ICONS, PADLOCK, PALETTES } from './data';
import { anchorOf, dollSlots } from './slots';

describe("the character screen's paper doll", () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const slots = (role: number, rank: number) =>
    [
      ...(dollSlots(role, XP_RANKS[rank - 1], MENU_SHOT)?.querySelectorAll<HTMLElement>('.sl') ??
        []),
    ].map(s => [
      s.dataset.who,
      s.dataset.piece,
      s.classList.contains('on'),
      s.querySelector('.n')?.textContent,
    ]);

  it('gives the marine a slot per piece, lit up to his rank, the rest with their rank', () => {
    expect(slots(ROLE.MARINE, 5)).toEqual([
      ['marine', 'helmet', true, undefined],
      ['marine', 'chest', true, undefined],
      ['marine', 'shoulders', false, 'rank 9'],
    ]);
    expect(slots(ROLE.MARINE, 1).map(s => s[2])).toEqual([false, false, false]);
    // The astronaut is the marine's class on the moon: the marine's pieces.
    expect(slots(ROLE.ASTRONAUT, 2).map(s => s.slice(0, 3))).toEqual([
      ['marine', 'helmet', true],
      ['marine', 'chest', false],
      ['marine', 'shoulders', false],
    ]);
  });

  it("shows the ninja's and the Hunter's own pieces", () => {
    expect(slots(ROLE.NINJA, 9).map(s => s.slice(0, 3))).toEqual([
      ['ninja', 'helmet', true],
      ['ninja', 'chest', true],
      ['ninja', 'shoulders', true],
    ]);
    expect(slots(ROLE.HUNTER, 1).map(s => s.slice(0, 3))).toEqual([
      ['hunter', 'helmet', false],
      ['hunter', 'chest', false],
      ['hunter', 'shoulders', false],
    ]);
  });

  it('has no slot for the xenomorph, who wears no armour', () => {
    expect(dollSlots(ROLE.XENO, XP_RANKS[9], MENU_SHOT)).toBeUndefined();
  });

  it('names each slot for the keyboard and the tooltip', () => {
    const s = dollSlots(ROLE.NINJA, XP_RANKS[1], MENU_SHOT)!.querySelectorAll<HTMLElement>('.sl');
    expect([...s].map(e => [e.tabIndex, e.getAttribute('aria-label')])).toEqual([
      [0, 'Helmet, +1 armour, rank 2'],
      [0, 'Chest plate, +1 armour, Locked until rank 5'],
      [0, 'Shoulder pads, +1 armour, Locked until rank 9'],
    ]);
    expect(s[0].querySelector('.tp')!.textContent).toBe('Helmet+1 armourrank 2');
  });

  it('points each slot at its part: the helmet over the shoulders over the chest, inside the picture', () => {
    const at = (y: number) => anchorOf(MENU_SHOT, y, 0).top;
    expect(at(1.7)).toBeLessThan(at(1.44));
    expect(at(1.44)).toBeLessThan(at(1.2));
    // The whole runner shows: the feet near the bottom, the head near the top.
    expect(at(0)).toBeGreaterThan(90);
    expect(at(0)).toBeLessThan(100);
    expect(at(1.8)).toBeGreaterThan(5);
    expect(anchorOf(MENU_SHOT, 1, 0.2).across).toBeCloseTo(-anchorOf(MENU_SHOT, 1, -0.2).across);
  });

  it('draws every icon on its grid with a colour for each pixel, the padlock inside the canvas', () => {
    for (const [who, pieces] of Object.entries(ICONS)) {
      for (const grid of Object.values(pieces)) {
        expect(grid.length).toBeLessThanOrEqual(ICON);
        expect([grid[0], grid.at(-1)]).not.toContain('.'.repeat(ICON));
        for (const row of grid) {
          expect(row).toHaveLength(ICON);
          for (const ch of row.replaceAll('.', '')) {
            expect(PALETTES[who as keyof typeof PALETTES][ch]).toMatch(/^#[0-9a-f]{6}$/);
          }
        }
      }
    }
    expect(PADLOCK.every(r => r.length == PADLOCK[0].length)).toBe(true);
  });
});
