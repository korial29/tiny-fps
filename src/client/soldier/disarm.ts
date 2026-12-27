// The weapon put away for a survival crawler's kill, or in the Jarl's fist (the user, 2026-12-13: it ran through the crawler
// and the hands fighting it): nothing in hand from the latch's first tick, on the corpse and on the
// zombie. What is worn on the body stays. No DOM.
import { KIND } from '../../shared/survival/crawler/data';
import type { PlayerState } from '../../shared/types';
import { holderOf } from '../jarl/state';
import { crawled, kindOf } from '../survival/crawler/kin';

/** Whether `p` is drawn with no weapon in hand: `was` whether he was last frame. */
export const emptied = (p: PlayerState, was = false): boolean =>
  crawled(p) || !!holderOf(p.id) || (was && !!p.down) || kindOf(p.id) === KIND.ZOMBIE;

/** `p` with his weapon in hand but none of the host's cuts drawn: a glory kill's own move is (glory/). */
export const stilled = (p: PlayerState): PlayerState => ({ ...p, swing: 0, charge: 0 });

/** `p` as drawn with bare hands: no weapon out, loading, aimed or lit. */
export const disarmed = (p: PlayerState): PlayerState => ({
  ...p,
  fists: true,
  wield: false,
  railed: false,
  rifled: false,
  flaked: false,
  rocketed: false,
  sided: false,
  zapping: false,
  charge: 0,
  reload: 0,
});
