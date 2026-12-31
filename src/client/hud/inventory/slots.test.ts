// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { XP_RANKS } from '../../../shared/rank/data';
import { MENU_SHOT } from '../lobby';
import { ART } from './art';
import { ICON_SIDE, PADLOCK } from './data';
import { halve, silhouette } from './draw';
import { pixelsOf } from './pixels';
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

  it('has no slot for the xeno, who wears no armour', () => {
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

  it('has every icon on its square with a colour for each letter, an empty pixel all round', () => {
    for (const pieces of Object.values(ART)) {
      for (const art of Object.values(pieces)) {
        const rows = art[1].split('|');
        expect(rows).toHaveLength(ICON_SIDE);
        expect([rows[0], rows.at(-1)]).toEqual(['', '']);
        expect(rows.every(r => r.length < ICON_SIDE && (r == '' || r[0] == ' '))).toBe(true);
        const last = String.fromCharCode(96 + art[0].length / 6);
        expect([...art[1]].every(c => c == ' ' || c == '|' || (c >= 'a' && c <= last))).toBe(true);
        expect(pixelsOf(art, ICON_SIDE).flat().filter(Boolean).length).toBeGreaterThan(2000);
      }
    }
    expect(PADLOCK.every(r => r.length == PADLOCK[0].length)).toBe(true);
  });

  it('reads a pixel by its letter in the palette, a space or a cut row as empty', () => {
    const [row] = pixelsOf(['000000ff8000', ' ab'], ICON_SIDE);
    expect(row).toHaveLength(ICON_SIDE);
    expect(row.slice(0, 4)).toEqual([undefined, [0, 0, 0], [255, 128, 0], undefined]);
  });

  it('halves an icon by averaging each 2 x 2 block', () => {
    const [a, b] = [
      [0, 0, 0],
      [100, 200, 40],
    ];
    const half = halve([
      [a, b, a, undefined],
      [b, a, undefined, undefined],
      [undefined, undefined, b, b],
      [undefined, a, b, b],
    ]);
    expect(half).toEqual([
      [[50, 100, 20], undefined],
      [undefined, b],
    ]);
  });

  it('fills a locked icon flat inside a dark rim', () => {
    const c = [9, 9, 9];
    const [dark, fill] = [
      [12, 15, 19],
      [61, 74, 88],
    ];
    expect(
      silhouette([
        [c, c, c, undefined],
        [c, c, c],
        [c, c, c],
      ]),
    ).toEqual([
      [dark, dark, dark, undefined],
      [dark, fill, dark],
      [dark, dark, dark],
    ]);
  });
});
