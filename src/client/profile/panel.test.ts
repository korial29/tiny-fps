// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { UNLOCKS, XP_RANKS } from '../../shared/rank/data';
import { pixelsOf } from '../hud/inventory/pixels';
import { WEAPON_NAMES } from './data';
import { rankPanel } from './panel';
import { weaponArt } from './weapons/icons';

describe("the preview's rank panel", () => {
  const rows = (el: HTMLElement) =>
    [...el.querySelectorAll('.w')].map(w => [
      w.firstElementChild!.textContent,
      w.lastElementChild!.textContent,
      !w.classList.contains('off'),
    ]);

  const tiles = (el: HTMLElement) =>
    [...el.querySelectorAll('.t')].map(t => [
      t.querySelector('b')!.textContent,
      t.querySelector('span')?.textContent,
      !t.classList.contains('off'),
    ]);

  it("lights the marine's weapons up to the rank and greys the rest with their rank", () => {
    const el = rankPanel(ROLE.MARINE, XP_RANKS[2] + 175);
    expect(el.querySelector('h5')!.firstChild!.textContent).toBe('Corporal');
    expect(el.querySelector('.xp')!.textContent).toBe('175 / 350 XP to Sergeant');
    expect((el.querySelector('.bar i') as HTMLElement).style.width).toBe('50%');
    expect(tiles(el)).toEqual([
      ['Pistol', undefined, true],
      ['Laser rifle + grenades', undefined, true],
      ['Laser sabre', undefined, true],
      ['Flak shotgun', 'rank 5', false],
      ['Rail gun', 'rank 6', false],
      ['Rocket launcher', 'rank 7', false],
    ]);
    expect(rows(el)).toEqual([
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

  it('has an icon of its own size and a name for every weapon a rank gives', () => {
    for (const [who, list] of Object.entries(UNLOCKS)) {
      for (const weapon of Object.keys(list)) {
        const art = weaponArt(who, weapon);
        expect(art, `${who} ${weapon}`).toBeDefined();
        const rowsOf = art![1].split('|');
        const width = Math.max(...rowsOf.map(r => r.length));
        expect(width).toBeLessThanOrEqual(80);
        expect(rowsOf.length).toBeLessThanOrEqual(66);
        expect(pixelsOf(art!, width).flat().filter(Boolean).length).toBeGreaterThan(200);
        expect(WEAPON_NAMES[who][weapon]).toBeTruthy();
      }
    }
  });

  it('has the xeno nothing to unlock but health and the escort', () => {
    const el = rankPanel(ROLE.XENO, 0);
    expect(rows(el)).toHaveLength(3);
    expect(el.textContent).toContain('nothing to unlock');
  });
});
