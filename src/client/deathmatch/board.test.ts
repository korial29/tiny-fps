// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createBoard, duel, ordinal } from './board';
import { rank } from './ranking';

const players = ['Bob', 'Ann', 'Cid', 'Dee'].map((name, id) => ({ id, name, color: `#00${id}` }));
const rows = (frags: number[]) => rank(players, new Map(frags.map((n, id) => [id, n])));

describe('the deathmatch score chips (the user, 2026-12-16)', () => {
  it('writes places as 1ST, 2ND, 3RD, 4TH, 11TH, 21ST', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual([
      '1ST',
      '2ND',
      '3RD',
      '4TH',
      '11TH',
      '12TH',
      '13TH',
      '21ST',
      '22ND',
      '101ST',
    ]);
  });

  it('shows the first and the second, or the first and the own player further down', () => {
    const r = rows([9, 7, 5, 1]);
    expect(duel(r, 1).map(x => x?.id)).toEqual([0, 1]);
    expect(duel(r, 0).map(x => x?.id)).toEqual([0, 1]);
    expect(duel(r, 3).map(x => x?.id)).toEqual([0, 3]);
    expect(duel(rank(players.slice(0, 1), new Map()), 0).map(x => x?.id)).toEqual([0, undefined]);
  });

  it('labels each chip with its place, the name (YOU for the own one) and the frags', () => {
    const [list, left, right] = ['hgroup', 'span', 'span'].map(t => document.createElement(t));
    const board = createBoard(list, left, right);
    board.update(rows([9, 7, 5, 1]), 3);
    expect([left.textContent, right.textContent]).toEqual(['1STBOB9', '4THYOU1']);
    expect(left.querySelector('abbr')!.className).toBe('p1');
    expect(right.querySelector('abbr')!.className).toBe('');
    expect(right.className).toBe('me');
    expect(left.className).toBe('');
    expect(left.style.getPropertyValue('--c')).toBe('#000');
    board.update(rows([9, 7, 5, 1]), 1);
    expect([left.textContent, right.textContent]).toEqual(['1STBOB9', '2NDYOU7']);
    expect(right.querySelector('abbr')!.className).toBe('p2');
    board.clear();
    expect([left.textContent, right.textContent]).toEqual(['', '']);
  });
});
