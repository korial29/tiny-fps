// What a shot meets on a man with a blade in hand: the ninja's katana, or the marine's sabre and its arm shield (the user,
// 2026-12-31; docs/WEAPON.md "The laser sabre"). The host's rule. No DOM, no Node API.
import { fends, frontal } from '../blade';
import type { Kit } from '../kit';
import type { Ball, PlayerState } from '../types';
import { guarding, parries } from './guard';

/**
 * What the blade or the shield of `p`, of `kit`, does with the ball `b` that reached him: 'parry' sends it back, 'block' stops it
 * there, undefined lets it through. The passive parry is a throw of the host's `dice` (0 to 1) against Kit.parry. A shield
 * held up stops a shot from ahead, and one just raised (parries()) always sends it back; a katana's guard stops none.
 */
export const shields = (
  p: PlayerState,
  b: Ball,
  kit: Pick<Kit, 'parry' | 'sabre'>,
  dice: () => number,
): 'parry' | 'block' | undefined => {
  if (kit.sabre && guarding(p)) {
    return frontal(p, b) ? (parries(p) ? 'parry' : 'block') : undefined;
  }
  return fends(p, b) && dice() < kit.parry ? 'parry' : undefined;
};
