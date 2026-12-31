// The troops' ammunition (the user, 2026-12-24): no pack nor rack serves a fighter nobody plays by
// hand (room/supply.ts), so his reserve never runs out. The reserve alone: his magazines, reloads,
// batteries, charge times and rates of fire are as they are. Not endless: the grenades, the smoke
// bombs, the ninja's bombs and the rockets (the launcher's, the wrist laser's) with the ninja's
// crossbow's bolts, in the same field, left at what the drop gave. A hero played by hand goes on from what he has. No DOM (supply.test.ts).
import { AMMO_MAX } from '../constants/guns';
import type { Kit } from '../kit';
import { SHURIKEN_MAX } from '../ninja/constants';
import type { PlayerState } from '../types';

/** `p`'s `field` back to `full`, for a weapon he carries (under 0: he does not). */
const fill = (p: PlayerState, field: 'ammo' | 'side' | 'rifle' | 'flak' | 'rail', full: number) => {
  const has = p[field] ?? -1;
  if (has >= 0 && has < full) {
    p[field] = full;
  }
};

/**
 * Fills the reserves of `p`, of the class of `kit`, in the fields the racks fill (gun/racks.ts): the
 * Hunter's disc and cannon and the ninja's kusarigama, in `rifle` and `rail`, come back on their own.
 */
export const supply = (p: PlayerState, kit: Kit): void => {
  if (!kit.gear) {
    return;
  }
  // The gun, the harpoon or the bow.
  fill(p, 'ammo', kit.ammo);
  if (kit.ninja) {
    fill(p, 'side', SHURIKEN_MAX);
  } else if (kit.hunter) {
    fill(p, 'side', AMMO_MAX);
    // The wrist laser's rounds; its rockets are in `shells`.
    fill(p, 'flak', kit.flak ?? 0);
  } else {
    fill(p, 'rifle', kit.rifle);
    fill(p, 'flak', kit.flak ?? 0);
    fill(p, 'rail', kit.rail);
  }
};
