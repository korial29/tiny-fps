// The marine's sabre on a drawn player of the game (the user, 2026-12-31): who bears it, his bout from frame to frame, and the
// moments where his body is a move set on the katana's hold (an execution, a glory kill, a saber lock).
import { EXEC } from '../../shared/constants/health';
import { ROLE } from '../../shared/kit';
import { clamp } from '../../shared/maths/clamp';
import type { PlayerState } from '../../shared/types';
import { isDictator } from '../dictator/state';
import { SEAT } from './data';
import { bare } from './motion/bare';
import { boutOn, createBout } from './motion/state';
import type { Bout, Play } from './motion/state';

/** How fast his body goes to a move set on the katana and back, per second. */
const LENDS = 9;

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

/** Whether his body is a move's, set on the katana's hold: an execution or a glory kill. */
export const lending = (p: PlayerState): boolean => !!p.wield && !!p.lock && p.exec === EXEC.KILLER;

/** What his gait reads: his hands empty while he bears the sabre, but through a move of the katana's. */
export const handsOf = (b: Bout | undefined, p: PlayerState): PlayerState =>
  b && p.wield && !lending(p) ? bare(p) : p;

/** His bout `dt` seconds on, its cut as `play` has it. */
export const bouting = (b: Bout, p: PlayerState, dt: number, play: Play): void => {
  boutOn(b, p, dt, play);
  const to = +lending(p);
  b.lent = clamp(b.lent + clamp(to - b.lent, -LENDS * dt, LENDS * dt));
};

/** How closed his hands are, left then right: the bout's, or `fists`, the move's, by `k`. */
export const gripped = (b: Bout, fists: readonly number[], k: number): number[] =>
  b.curls.map((c, i) => c + (Math.max(fists[i], i * SEAT.curl) - c) * k);
