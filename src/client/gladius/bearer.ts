// The marine's sabre on a drawn player of the game (the user, 2026-12-31): who bears it, his bout from frame to frame, and the
// cut it plays.
import { ROLE } from '../../shared/kit';
import { CUT } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { isDictator } from '../dictator/state';
import { breaking } from '../duel/clinch';
import type { Clinch } from '../duel/clinch';
import { bare } from './motion/bare';
import { createBout } from './motion/state';
import type { Bout, Play } from './motion/state';

/** Whether the blade of `p`, of the class `role`, is the laser sabre: the marine's, but not a guard's, nor the Dictator's, both of his class. */
export const sabred = (p: PlayerState, role?: number): boolean =>
  (!role || role === ROLE.ASTRONAUT) && !p.halberd && !isDictator(p.id);

/** His bout this frame, before boutOn(): a new one as he takes the sabre, none once it is put away. */
export const boutOf = (
  was: Bout | undefined,
  p: PlayerState,
  role: number | undefined,
  own = false,
): Bout | undefined =>
  sabred(p, role) && (p.wield || (was && was.w > 0 && !p.down))
    ? (was ?? createBout(p.id, own))
    : undefined;

/** What his gait reads: his hands empty while he bears the sabre. */
export const handsOf = (b: Bout | undefined, p: PlayerState): PlayerState =>
  b && p.wield ? bare(p) : p;

/** Where the cut of `p`, drawn by `r`, is for his bout: his own, or the slash that breaks a saber lock. */
export const playOf = (r: { prog: number; clinch?: Clinch }, p: PlayerState): Play => ({
  prog: r.prog,
  cut: r.clinch && breaking(r.clinch) >= 0 ? CUT.SLASH : (p.cut ?? 0),
});
