// A skin drawn out of the frame, for the armour cut out of it: the ninja's body under his clothes
// (ninja/garb/), which hide some of it. Into a Verts of its own kept from frame to frame, never a
// plain array: one through skin() and armor() leaves them generic for good, for every class
// (docs/PERFORMANCE.md, rule 10; the ninja's outfit of 2026-12-25 did, #1187).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Skin } from '../skin/lofts';
import { skin } from '../skin/pose';
import { Verts, room } from '../verts';
import type { Out } from '../verts';

const under = new Verts();

/** Draws `s` aside as skin() does, and appends to `out` only what `cut` then adds to it, given where it was drawn. */
export const aside = (
  out: Out,
  s: Skin,
  at: { pos: Vec3[]; rot: Quat[] },
  colors: number[][],
  face: ArrayLike<number> | undefined,
  cut: (o: Out, from: number) => void,
) => {
  under.length = 0;
  skin(under, s, at, colors, face);
  const from = under.length;
  cut(under, 0);
  const n = under.length - from;
  const w = out.length;
  const a = room(out, n);
  for (let i = 0; i < n; i++) {
    a[w + i] = under.a[from + i];
  }
  out.length = w + n;
};
