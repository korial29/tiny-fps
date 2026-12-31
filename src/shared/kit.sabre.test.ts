import { describe, expect, it } from 'vitest';
import { BEACH } from './beach';
import { KITS, ROLE, kitOf } from './kit';
import { MOON } from './moon';
import { ROOFTOPS } from './map';
import { ARM, armOf } from './protocol/arm';
import { FRAG } from './protocol/text';
import { RANK_MAX } from './rank/data';
import type { Throne } from './boss/match';
import { bossKit } from './room/boss/keys';
import { SERAPH } from './seraph';

const MAPS = [ROOFTOPS, MOON, BEACH, SERAPH];

describe('the marine’s laser sabre in place of his katana (the user, 2026-12-31)', () => {
  it('is the blade of the marine and the astronaut on every map and at every rank, never a katana', () => {
    for (const def of MAPS) {
      for (const role of [ROLE.MARINE, ROLE.ASTRONAUT]) {
        for (const rank of [undefined, 1, 3, RANK_MAX]) {
          const kit = kitOf(role, def, rank);
          expect(kit.sabre).toBe(true);
          expect(armOf(FRAG.BLADE, kit)).toBe(ARM.SABRE);
        }
      }
    }
  });

  it('is nobody else’s: the ninja keeps his katana, the others their claws and blades, without a parry', () => {
    const { NINJA, XENO, HUNTER } = ROLE;
    expect(KITS[NINJA].sabre).toBeUndefined();
    expect(armOf(FRAG.BLADE, KITS[NINJA])).toBe(ARM.KATANA);
    expect(armOf(FRAG.BLADE, KITS[HUNTER])).toBe(ARM.BLADES);
    expect([XENO, HUNTER].map(r => [KITS[r].sabre, KITS[r].parry])).toEqual([
      [false, 0],
      [false, 0],
    ]);
  });

  it('is not the Dictator’s, of the same class: no shield before his shots', () => {
    const { sabre, parry } = bossKit(KITS[ROLE.MARINE], { act: 0 } as Throne);
    expect([sabre, parry]).toEqual([false, 0]);
  });
});
