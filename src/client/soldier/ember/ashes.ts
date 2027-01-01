// The runner of a dead man burnt away (burns.ts), as animate() finds him. No DOM.
import type { PlayerState } from '../../../shared/types';
import type { Runner } from '../types';

/** Whether nothing is left of the body of `r`. */
export const ashen = (r?: Runner): boolean => r?.ember === 1;

/**
 * Whether nothing of `p` is to be moved this frame: burnt away and still down. A survival xeno's
 * pool spreads on. Back up, his old runner is dropped from `book`: he starts whole, on a new one.
 */
export const ashes = (book: Map<number, Runner>, p: PlayerState, dt: number): boolean => {
  const r = book.get(p.id);
  if (!r || !ashen(r)) {
    return false;
  }
  if (!p.down) {
    book.delete(p.id);
    return false;
  }
  if (r.pool !== undefined) {
    r.pool += dt;
  }
  return true;
};
