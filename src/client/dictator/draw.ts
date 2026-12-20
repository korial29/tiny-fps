// The Dictator's pieces on his body (dictator/): the collar, mantle and stole on his chest, the
// belt and the coat's skirt on his pelvis, the coat's tails on his thighs and shins, the beard on
// his head, each made once per level of detail (wear.ts, regalia.ts) and placed on its joint as a
// rigid piece (soldier/draw.ts's `rigid`, into the store); his throne under him in phase 1.
import type { Vec3 } from '../mesh';
import { JOINT as J, axis } from '../rig';
import { LIMB } from '../../shared/types';
import { placeHunterPart } from '../soldier/hunter';
import { ofLimb } from '../soldier/maimed';
import type { Dress } from '../soldier/types';
import { beard, belt, stole } from './regalia';
import { throne } from './throne';
import { collar, hips, mantle, tail } from './wear';

/** Each piece's vertices by its key and level of detail, made at its first sight. */
const made = new Map<string, number[]>();

/** The piece `key` at the level `lod`, made by `make` the first time. */
export const pieceOf = (key: string, lod: number, make: (lod: number) => number[]) => {
  const k = `${key} ${lod}`;
  let v = made.get(k);
  if (!v) {
    v = make(lod);
    made.set(k, v);
  }
  return v;
};

/** Every piece by its key, joint and maker: [key, joint, make]. */
export const PIECES: [string, number, (lod: number) => number[]][] = [
  ['collar', J.CHEST, collar],
  ['mantle', J.CHEST, mantle],
  ['stole', J.CHEST, stole],
  ['belt', J.PELVIS, belt],
  ['skirt', J.PELVIS, hips],
  ['beard', J.HEAD, beard],
  ['tail.R', J.THIGH_R, lod => tail(lod, 1, false)],
  ['tail.L', J.THIGH_L, lod => tail(lod, -1, false)],
  ['hem.R', J.SHIN_R, lod => tail(lod, 1, true)],
  ['hem.L', J.SHIN_L, lod => tail(lod, -1, true)],
];

/** The levels a piece is made at: far, near and close (soldier()'s lod 0, 1 and 3). */
export const LODS = [0, 1, 3];

/**
 * Makes every piece at level `lod`, and the throne: at the match's load (soldier/rehearse.ts
 * fitting()), not in a frame. All three levels took 33 ms (2026-12-19).
 */
export const warmDictator = (lod: number) => {
  for (const [key, , make] of PIECES) {
    pieceOf(key, lod, make);
  }
  pieceOf('throne', lod, throne);
};

/** Draws the Dictator's pieces on the posed body of `d`, and his throne under him when `seated`, turned to `yaw`. */
export const regalia = (d: Dress, seated: boolean, yaw: number) => {
  const { r, s, rigid } = d;
  const lod = d.lod > 2 ? 3 : d.lod;
  const cuts = r.cut ? [r.cut, ...(r.rest ?? [])] : [];
  for (const [key, j, make] of PIECES) {
    // A piece goes with the limb a cut takes (limbs.ts): the trunk's stay.
    if (cuts.some(c => c.limb !== LIMB.NONE && ofLimb(j, c.limb))) {
      continue;
    }
    const v = pieceOf(key, lod, make);
    rigid(`dictator ${key} ${lod}`, s.pos[j], s.rot[j], (o, at, q) => placeHunterPart(o, v, at, q));
  }
  if (seated) {
    const v = pieceOf('throne', lod, throne);
    const { p } = r;
    const at: Vec3 = [p.x, p.y, p.z];
    rigid(`dictator throne ${lod}`, at, axis([0, 1, 0], yaw), (o, a, q) =>
      placeHunterPart(o, v, a, q),
    );
  }
};
