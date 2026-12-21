// Runners standing in the plain guard under the combat-ready stances (src/client/ready/), for what is
// measured or pinned on it: the shapes, the guards of a lock's end, the holds on the look.
import { createRunner } from '../src/client/soldier/runner';
import type { Runner } from '../src/client/soldier/types';
import type { Choice, PlayerState } from '../src/shared/types';

/** A runner of `p` who never takes his class's stance. */
export const plainRunner = (p: PlayerState, look?: Choice, build = 0): Runner =>
  createRunner(p, undefined, build, look, false, true);

/** Puts plain runners in `book` for those of `ps` not in it yet: animate() keeps them. */
export const plainly = (
  book: Map<number, Runner>,
  ps: PlayerState[],
  looks?: ReadonlyMap<number, Choice>,
): void => {
  for (const p of ps) {
    if (!book.has(p.id)) {
      book.set(p.id, plainRunner(p, looks?.get(p.id)));
    }
  }
};
