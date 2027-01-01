// Where the head's and the neck's skin hang on the joints, once the mesh is shaped and sized.
import { clamp } from '../../../shared/maths/clamp';
import { KIND } from '../../face/features';
import { JOINT as J } from '../../rig';
import { lerp } from '../../shape/vec';
import { THROAT } from '../data/head';
import { female, jawed } from '../head';
import { TRUNK } from '../lofts';
import type { Skin } from '../lofts';

/** The joints of the neck's own skin; the shoulders' tops, on a collarbone, keep theirs. */
const NECK: readonly number[] = [J.CHEST, J.NECK, J.HEAD];

/**
 * The place on the trunk's chain (2 the chest, 3 the neck, 4 the head) of the man's rest skin at height `y`, `aq`
 * radians from the front: even along the skin from the neck's foot, up the throat and out under the jaw, so a turn
 * is shared by all of it, to the face, which is the head's alone.
 */
const along = (y: number, aq: number): number => {
  const { foot, from, face, out, back } = THROAT;
  const { low, high, w } = jawed(aq + Math.min((back[0] - aq) * (1 - back[1]), 0), y);
  const [up, over] = [
    low - foot,
    Math.hypot(high - low, out[0], out[1] * Math.max(Math.cos(aq), 0)),
  ];
  const t = (Math.min(y, low) - foot + over * clamp(w / face)) / (up + over);
  return lerp(from, TRUNK.chain.length - 1, clamp(t));
};

/**
 * The skin `s` with the joints of its neck and its head by where the jaw is. The head's shape is made and the
 * woman's is sized on weights by height alone (head.ts hang()): there the chin and the jaw, half the neck's,
 * lagged behind a turned head and sheared into a roll (the user, 2027-01-01).
 */
export const hung = (s: Skin, fem: number): Skin => {
  const [j, w] = [s.j.slice(), s.w.slice()];
  const v = s.u ?? s.v;
  female(fem);
  for (let i = 0; i < w.length; i++) {
    const y = v[i * 6 + 1];
    if (
      s.g[i] == KIND.HEAD ||
      (s.g[i] == KIND.BODY &&
        y > THROAT.foot &&
        NECK.includes(j[2 * i]) &&
        NECK.includes(j[2 * i + 1]))
    ) {
      const u = along(y, Math.atan2(Math.abs(v[i * 6]), -v[i * 6 + 2]));
      const g = Math.min(Math.floor(u), TRUNK.chain.length - 2);
      j.set([TRUNK.chain[g], TRUNK.chain[g + 1]], 2 * i);
      w[i] = u - g;
    }
  }
  female(0);
  return { ...s, j, w };
};
