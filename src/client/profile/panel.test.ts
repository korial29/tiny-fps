// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { XP_RANKS } from '../../shared/rank/data';
import { rankPanel } from './panel';

describe("the preview's rank panel", () => {
  const rows = (el: HTMLElement) =>
    [...el.querySelectorAll('.w')].map(w => [
      w.firstElementChild!.textContent,
      w.lastElementChild!.textContent,
      !w.classList.contains('off'),
    ]);

  it("lights the marine's weapons up to the rank and greys the rest with their rank", () => {
    const el = rankPanel(ROLE.MARINE, XP_RANKS[2] + 175);
    expect(el.querySelector('h5')!.firstChild!.textContent).toBe('Corporal');
    expect(el.querySelector('.xp')!.textContent).toBe('175 / 350 XP to Sergeant');
    expect((el.querySelector('.bar i') as HTMLElement).style.width).toBe('50%');
    const r = rows(el);
    expect(r.slice(0, 6)).toEqual([
      ['Pistol', 'rank 1', true],
      ['Laser rifle + grenades', 'rank 2', true],
      ['Laser sabre', 'rank 3', true],
      ['Flak shotgun', 'rank 5', false],
      ['Rail gun', 'rank 6', false],
      ['Rocket launcher', 'rank 7', false],
    ]);
    expect(r.slice(6)).toEqual([
      ['+2 HP', 'rank 4', false],
      ['+2 HP', 'rank 8', false],
      ['Escort soldier', 'rank 8', false],
    ]);
  });

  it('tells the Hunter the rank of his laser’s rockets (the user, 2026-12-30)', () => {
    const at = (rank: number) => rows(rankPanel(ROLE.HUNTER, XP_RANKS[rank - 1]));
    expect(at(6)).toContainEqual(['Laser rockets', 'rank 7', false]);
    expect(at(7)).toContainEqual(['Laser rockets', 'rank 7', true]);
    expect(rankPanel(ROLE.MARINE, 0).textContent).not.toContain('Laser rockets');
  });

  it('has the xeno nothing to unlock but health and the escort', () => {
    const el = rankPanel(ROLE.XENO, 0);
    expect(rows(el)).toHaveLength(3);
    expect(el.textContent).toContain('nothing to unlock');
  });
});
