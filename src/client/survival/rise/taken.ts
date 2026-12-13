// Whose body a zombie got up from (survival/crawler/zombie.ts in shared): that body is no longer
// where the man fell, whatever becomes of the zombie, until he is back. No DOM.
import type { PlayerState } from '../../../shared/types';
import { zombieOf } from '../crawler/kin';

/** Each man down whose body rose, by his id: the zombie's. */
const taken = new Map<number, number>();

/**
 * The id of the zombie that took the body of `p` as he lies there this time, among the players
 * `drawn`, or nothing. A zombie he left in an earlier death takes nothing: only one seen getting up
 * while he is down. The same zombie from then on, put down or gone, until he is back up.
 */
export const takenBy = (
  p: Pick<PlayerState, 'id' | 'down'>,
  drawn: readonly PlayerState[],
): number | undefined => {
  if (!p.down) {
    taken.delete(p.id);
    return undefined;
  }
  const id = zombieOf(p.id);
  if (id !== undefined && drawn.some(q => q.id === id && !!q.rise && !q.down)) {
    taken.set(p.id, id);
  }
  return taken.get(p.id);
};
