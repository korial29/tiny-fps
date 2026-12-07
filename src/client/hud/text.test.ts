import { describe, expect, it } from 'vitest';
import { slotted, WEAPON } from '../play/input';
import { CONTROLS } from './text';

const NAMES: Record<number, string> = {
  [WEAPON.BLADE]: 'wrist blades',
  [WEAPON.SIDE]: 'pistol',
  [WEAPON.GUN]: 'harpoon',
  [WEAPON.RAIL]: 'shoulder cannon',
  [WEAPON.RIFLE]: 'disc',
  [WEAPON.FLAK]: 'wrist laser',
};

describe('controls help', () => {
  it('lists the Hunter weapons on the keys of his slots', () => {
    const rows = CONTROLS.find(([group]) => group === 'Hunter')![1];
    for (let slot = 0; slot < 6; slot++) {
      const row = rows.find(([keys]) => keys === String(slot + 1))!;
      expect(row[1].startsWith(NAMES[slotted(slot, true, true)])).toBe(true);
    }
  });
});
