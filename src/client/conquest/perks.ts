// The region bonuses the player holds (shared/perks/data.ts; the user, 2026-12-18): every region
// whose 3 territories are all his, his home region too. Losing one of them loses its bonus.
import { PERKS } from '../../shared/perks/data';
import type { Perk } from '../../shared/perks/data';
import { TERRITORIES } from './data';
import { held } from './enemy';
import type { Conquest } from './types';

/** The bonuses of the regions the player holds whole, in ring order (REGIONS). */
export const perksOf = (c: Conquest): Perk[] => {
  const mine = new Set(held(c, c.role));
  return PERKS.filter(r => TERRITORIES.every(t => t.region != r || mine.has(t.id)));
};
