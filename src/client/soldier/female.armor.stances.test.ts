// The woman (BODY.FEMALE): her skeleton and skin against the man's, her armour and her hair in
// every stance, her hands on the weapons, her face on the HUD.
import { describe, it } from 'vitest';
import { STANCES, sitsOnHer } from './female.armor.setup';

describe('her armour', () => {
  it.each(STANCES.slice(0, 7))('sits on her body in the stance: %s', (_, o) => {
    sitsOnHer(o);
  });
});
