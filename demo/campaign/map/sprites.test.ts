import { describe, expect, it } from 'vitest';
import { CLASSES } from '../../../src/client/campaign/data';
import { ROLE } from '../../../src/shared/kit';
import { heroOf, heroRows, LEGS, PADLOCK, PALM, PLATE, ROCKET, widthOf } from './sprites';
import type { Sprite } from './sprites';

const letters = (s: Sprite, rows: readonly string[]) =>
  [...new Set(rows.join('').replace(/\./g, ''))].filter(ch => !(ch in s.legend));

describe('sprites', () => {
  it('draws every campaign class as a 16 x 16 hero, standing and walking, on the planet and the moon', () => {
    for (const role of CLASSES) {
      for (const moon of [false, true]) {
        const hero = heroOf(role, moon);
        for (let step = 0; step < LEGS.length; step++) {
          const rows = heroRows(hero, step);
          expect(rows).toHaveLength(16);
          expect(widthOf(rows)).toBe(16);
          expect(letters(hero, rows)).toEqual([]);
        }
      }
    }
  });

  it('suits the marine and the ninja on the moon, not the hunter', () => {
    expect(heroOf(ROLE.MARINE, true)).toBe(heroOf(ROLE.NINJA, true));
    expect(heroOf(ROLE.MARINE, true)).not.toBe(heroOf(ROLE.MARINE, false));
    expect(heroOf(ROLE.HUNTER, true)).toBe(heroOf(ROLE.HUNTER, false));
  });

  it('gives the props even rows and known letters', () => {
    expect(widthOf(PLATE)).toBe(9);
    for (const s of [PALM, ROCKET, PADLOCK]) {
      widthOf(s.rows);
      expect(letters(s, s.rows)).toEqual([]);
    }
  });
});
