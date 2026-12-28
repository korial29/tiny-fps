// The escaping player's kit (docs/ESCAPE.md): his class's at rank 1, whatever his profile's rank and
// bonuses, with no blade of its own: he holds what he has found alone (step.ts).
import { kitOf } from '../kit';
import type { Kit } from '../kit';
import type { Trait } from '../types';
import type { WorldDef } from '../world';
import { ESCAPE_RANK } from './data';

const CAPTIVE = new Map<Kit, Kit>();

/** The kit of a person of class `role` on the map `def`: a captive's in the escape, kitOf()'s elsewhere. The host's and his page's. */
export const playerKit = (
  role: number | undefined,
  def: Pick<WorldDef, 'helmets' | 'escape'>,
  rank?: number,
  perks?: readonly string[],
  trait?: Trait,
): Kit => {
  if (!def.escape) {
    return kitOf(role, def, rank, perks, trait);
  }
  const kit = kitOf(role, def, ESCAPE_RANK);
  let out = CAPTIVE.get(kit);
  if (!out) {
    CAPTIVE.set(kit, (out = { ...kit, katana: false, captive: true }));
  }
  return out;
};
