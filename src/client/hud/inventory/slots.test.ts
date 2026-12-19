// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { XP_RANKS } from '../../../shared/rank/data';
import { MENU_SHOT } from '../lobby';
import { ICON, ICONS, MATERIALS, PADLOCK } from './data';
import { halve, outlined, rampOf, toneOf } from './draw';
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
          for (const ch of row.replaceAll('.', '').replaceAll('*', '')) {
            expect(MATERIALS[who as keyof typeof MATERIALS][ch.toLowerCase()]).toBeDefined();
          }
        }
      }
    }
    expect(PADLOCK.every(r => r.length == PADLOCK[0].length)).toBe(true);
  });

  it('shades a patch from the top left: the bright rim of a metal, base inside, shadow at the bottom right', () => {
    const ramps = {
      s: [['0', '1', '2', '3', '4', '5'], true] as const,
      c: [['0', '1', '2', '3', '4', '5'], false] as const,
    };
    const metal = ['sssss', 'sssss', 'sssss', 'sssss', 'sSsss'];
    const tones = (art: string[], r: typeof ramps) =>
      art.map((row, y) => [...row].map((_, x) => toneOf(art, x, y, r as never)).join(''));
    // The seam ('S') is an edge: the pixel above it falls in shadow, the one after it catches the light.
    expect(tones(metal, ramps)).toEqual(['33331', '32220', '32110', '10110', '10100']);
    // A metal lame under a seam row: its top row at the highlight, a bevel.
    expect(tones(['sss', 'SSS', 'sss', 'sss'], ramps).slice(2)).toEqual(['331', '100']);
    expect(tones(['ccc', 'ccc', 'ccc'], ramps)).toEqual(['221', '210', '100']);
    // A metal's base is grained: a lighter (4) and a darker (5) speck here and there, cloth never.
    const wide = Array.from({ length: 12 }, () => 's'.repeat(12));
    const grain = tones(wide, ramps).join('');
    expect(grain).toContain('4');
    expect(grain).toContain('5');
    expect(
      tones(
        Array.from({ length: 12 }, () => 'c'.repeat(12)),
        ramps,
      ).join(''),
    ).not.toMatch(/[45]/);
    expect(toneOf(['s*'], 1, 0, ramps as never)).toEqual([255, 255, 255]);
    // The tones from a base: toward the outline in shadow, toward white in the light and the grain.
    const [ramp, isMetal] = rampOf(['#808080', true]);
    expect(isMetal).toBe(true);
    expect(ramp.map(c => c.map(Math.round).join())).toEqual([
      '70,72,74',
      '128,128,128',
      '166,166,166',
      '217,217,217',
      '143,143,143',
      '114,114,115',
    ]);
  });

  it('halves an icon by averaging each 2 x 2 block, and smooths the outline in a curve step', () => {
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
    // A step: the outline pixel touching the art on two sides takes some of its colour.
    const framed = outlined([
      [b, undefined],
      [b, b],
    ]);
    expect(framed).toHaveLength(4);
    expect(framed[0][0]).toEqual([12, 15, 19]);
    expect(framed[1][2]!.map(Math.round)).toEqual([52, 98, 28]);
    expect(framed[3][3]).toEqual([12, 15, 19]);
  });
});
