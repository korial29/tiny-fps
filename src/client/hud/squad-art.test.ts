import { describe, expect, it } from 'vitest';
import { SQUAD_ART, SQUAD_ART_KEYS } from './squad-art';
import { ROLE } from '../../shared/kit';

const FIELDED: number[] = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];

describe('squad-art', () => {
  it('has Assault, Scouts and Heavy for each class that fields squads, none for the others', () => {
    expect(SQUAD_ART).toHaveLength(Object.keys(ROLE).length);
    for (const role of Object.values(ROLE)) {
      expect(SQUAD_ART[role]).toHaveLength(FIELDED.includes(role) ? 3 : 0);
    }
  });

  it('fills its 64 x 64 tiles, each pixel a colour of its palette', () => {
    for (const [palette, pixels] of SQUAD_ART.flat()) {
      expect(pixels).toHaveLength(64 * 64);
      expect(palette).toMatch(/^([0-9a-f]{6})+$/);
      const keys = SQUAD_ART_KEYS.slice(0, palette.length / 6);
      expect([...new Set(pixels)].filter(ch => !keys.includes(ch))).toEqual([]);
    }
  });

  it('shows no two squads with the same picture', () => {
    const pixels = SQUAD_ART.flat().map(([, p]) => p);
    expect(new Set(pixels).size).toBe(9);
  });
});
