// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { LINE } from '../voice/clips';
import { createHud } from '../hud/create';
import { setLook } from '../survival/look';
import { playerColor } from '../../shared/deathmatch';
import type { Result } from '../../shared/protocol/text';
import { endLine, table, verdict } from './result';

const res = (id: number, frags: number): Result => ({
  id,
  name: `p${id}`,
  team: 2 + id,
  caps: 0,
  returns: 0,
  frags,
});
const players = [res(0, 4), res(1, 9), res(2, 9), res(3, 1)];

describe('the deathmatch result', () => {
  it('names the single winner in his colour, else a draw in white', () => {
    const color = (t: number) => `c${t}`;
    expect(verdict([1], players, color)).toEqual({ title: 'P1 WINS', color: 'c3' });
    expect(verdict([1, 2], players, color)).toEqual({ title: 'DRAW', color: '#fff' });
    expect(verdict([], players, color).title).toBe('DRAW');
    expect(verdict(undefined, players, color).title).toBe('DRAW');
  });

  it('tables the players by frags, the lowest id first among equals', () => {
    expect(table(players).map(p => p.id)).toEqual([1, 2, 0, 3]);
  });

  it('says win, draw or loss to the own player by the ids at the top', () => {
    expect(endLine([1], 1)).toBe(LINE.WIN);
    expect(endLine([1, 2], 2)).toBe(LINE.DRAW);
    expect(endLine([1], 2)).toBe(LINE.LOSS);
    expect(endLine(undefined, 2)).toBe(LINE.LOSS);
  });

  it('fills the HUD end screen and the ranking in player colours', () => {
    setLook('deathmatch');
    const screen = document.createElement('div');
    const hud = createHud(screen);
    hud.end({ score: [0, 0], players, top: [1] }, 5);
    expect(screen.querySelector('section h6')!.textContent).toBe('P1 WINS');
    const rows = [...screen.querySelectorAll('section tr')].slice(1);
    expect(rows.map(r => r.firstElementChild!.textContent)).toEqual(['p1', 'p2', 'p0', 'p3']);
    expect((rows[0] as HTMLElement).style.color).not.toBe('');
    hud.ranking([{ id: 1, name: 'p1', color: playerColor(3), frags: 9, rank: 1, place: 1 }], 1);
    expect(screen.querySelectorAll('hgroup bdo')).toHaveLength(1);
    expect(screen.querySelector('nav span')!.textContent).toBe('1STYOU9');
    // The recap's frame while he is down (the user, 2026-12-23), gone once he is up.
    hud.down(1, 8);
    expect(screen.classList.contains('dw')).toBe(true);
    hud.down(0, 0);
    expect(screen.classList.contains('dw')).toBe(false);
    setLook('ctf');
  });
});
