// The moon's space helmet, to the shape of the marine's helmet the user gave (2026-11-11, a
// picture of its front; until then a wider one with a long snout): a boxy hard shell; a block on
// top, set back from the brow, with a pale bar in segments across its front; a tall green visor
// under a heavy brow, its lower edge falling from its ends to the jaw box, which comes up into its
// middle; the jaw box with a short slot at its top and four vent slots under it; a vent each side
// of the visor; a tall plate on each ear with a light strip; L-shaped
// blocks down the sides; a ring at the neck. A pure function of the head joint's place: no state,
// no DOM. Built once per level of detail, in the head's own frame (the head joint's rest pose,
// metres, -z the front) and appended where the head is.
import { GLOW, glow } from '../flag/flag';
import { aim, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { IRON, SCALE, SHELL } from './constants';
import { kit } from './kit';
import { shrunk } from './constants';

/**
 * Appends the helmet at level of detail `lod` (0 far, 1 near, 2 and up close) on the head joint at
 * `at` turned by `q` (see solve() in rig.ts), in `rgb`, the team's colour (0 to 1): the strips on
 * the ear plates, which glow. The far helmet is the shell and the visor.
 */
export const helmet = (out: Out, at: Vec3, q: Quat, rgb: number[], lod: number) => {
  const k = kit(lod);
  const head = (v: Vec3) => turn(q, v);
  /** Places `src` scaled by `s` at `p` in the head's frame (shrunk by SCALE about the shell's middle), its axis along `to`, its x as near `side` as it can be. */
  const part = (src: number[], p: Vec3, to: Vec3, side: Vec3, s: Vec3, tint?: number[]) => {
    const [r, u, f] = aim(to, side);
    const o = head(shrunk(p));
    place(
      out,
      src,
      [at[0] + o[0], at[1] + o[1], at[2] + o[2]],
      [head(r), head(u), head(f)],
      [0, 0, 0],
      s.map(v => v * SCALE) as Vec3,
      tint,
    );
  };
  const asIs = (src: number[], tint?: number[]) =>
    part(src, [0, 0, 0], [0, 0, -1], [1, 0, 0], [1, 1, 1], tint);
  // All of it is built in the head's frame already, but the collar (a unit tube).
  for (const src of [
    k.shell,
    k.visor,
    k.rim,
    k.guard,
    k.vents,
    k.plates,
    k.intakes,
    k.cheeks,
    k.scratches,
  ]) {
    asIs(src);
  }
  if (!lod) {
    return;
  }
  part(k.collar, [0, SHELL.rim - 0.005, 0], [0, 1, 0], [1, 0, 0], [0.085, 0.098, 0.03], IRON);
  const from = out.length;
  asIs(k.strips, rgb);
  glow(out, from, GLOW);
};
