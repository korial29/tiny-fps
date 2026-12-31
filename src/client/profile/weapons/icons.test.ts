import { describe, expect, it } from 'vitest';
import { UNLOCKS } from '../../../shared/rank/data';
import { WEAPON_ART } from './art';
import { weaponArt } from './icons';

describe("the rank panel's weapon icons", () => {
  it("draws the marine's sabre with its own art, not the ninja's katana", () => {
    expect(weaponArt('marine', 'sabre')).toBe(WEAPON_ART.marine.sabre);
    expect(weaponArt('marine', 'sabre')).not.toBe(weaponArt('ninja', 'katana'));
  });

  it('has an icon for every weapon a rank gives', () => {
    for (const [who, weapons] of Object.entries(UNLOCKS)) {
      for (const weapon of Object.keys(weapons)) {
        expect(weaponArt(who, weapon), `${who}.${weapon}`).toBeDefined();
      }
    }
  });
});
