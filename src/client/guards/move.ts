// The guards' halberd in both hands, in a fight (data/halberd.ts HOLDS, MOVES). A placeholder for the
// attacks: the arms alone, straight from one key to the next. The animated ones come next (#1225).
import { mix } from '../mesh';
import type { Pose } from '../rig';
import type { Attack } from './attack';
import { HOLDS, MOVES } from './data/halberd';
import { held } from './hold';

/** The pose `from` with the halberd in both hands, wherever `a` has it. */
export const borne = (from: Pose, a?: Attack): Pose => {
  if (!a) {
    return held(2)(from);
  }
  const { at, up } = HOLDS[2];
  const rest = { at, up };
  const { wound, struck } = MOVES[a.kind];
  const set = a.strike * MOVES.set;
  // Wound up by `set`, on to the strike, then back to the hold.
  const [p, q, k] =
    a.at < set
      ? [rest, wound, a.at / set]
      : a.at < a.strike
        ? [wound, struck, (a.at - set) / (a.strike - set)]
        : [struck, rest, (a.at - a.strike) / (1 - a.strike)];
  return held(2, { at: mix([...p.at], [...q.at], k), up: mix([...p.up], [...q.up], k) })(from);
};
