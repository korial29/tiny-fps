// The ninja's crossbow sits in the rocket launcher's fields (shared/crossbow/constants.ts), and a
// player's state does not say his class. The drawing and the sounds, which do know it, mark the
// state here: kindOf() (gun/kinds.ts) then holds and reloads it as the laser rifle, not as the launcher.
import type { PlayerState } from '../../../shared/types';

/** `p`, said to hold the crossbow when he is a `ninja` with the launcher's fields in hand; himself otherwise. */
export const marked = <P extends Pick<PlayerState, 'rocketed' | 'crossbow'>>(
  p: P,
  ninja: boolean | undefined,
): P => (ninja && p.rocketed && !p.crossbow ? { ...p, crossbow: true } : p);
