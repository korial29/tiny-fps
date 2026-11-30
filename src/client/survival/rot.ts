// Survival's fallen xenomorphs (the user, 2026-11-30: they cluttered the view): a body and its pool
// go XENO_ROT after it fell, its name tag at once. When it fell is when this client first saw it
// down. No DOM.
import { XENO_ROT } from '../../shared/survival';
import type { PlayerState } from '../../shared/types';

export const createRot = () => {
  /** When each fallen xenomorph was first seen down, in ms. */
  const fell = new Map<number, number>();
  return {
    /** Notes who of `others` lies down at `now`, a xenomorph by `xeno`. */
    see(others: PlayerState[], now: number, xeno: (id: number) => boolean) {
      for (const p of others) {
        if (!p.down || !xeno(p.id)) {
          fell.delete(p.id);
        } else if (!fell.has(p.id)) {
          fell.set(p.id, now);
        }
      }
    },
    /** Whether the body of `id` is gone at `now`. */
    gone: (id: number, now: number): boolean => now - (fell.get(id) ?? now) > XENO_ROT * 1000,
  };
};
