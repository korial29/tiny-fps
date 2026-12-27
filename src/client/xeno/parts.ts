import { footKeels, kneeKeel } from './keel';
import { CHITIN, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { XENO_THIGH, axis, mul, turn } from '../rig';
import type { Quat } from '../rig';
import { room } from '../verts';
import type { Out } from '../verts';
import { clavicles, elbow, heel } from './limbs';
import { tubes } from './tubes';
import { metatarsal, toes } from './foot';
import { sinews } from './shin';
import { ribs } from './body';
import { loin, thighPlates } from './plates';
import { peaks } from './peak';
import { grow, jaw, skull } from './head';
import { dome, mottle } from './dome';
import { folds } from './cheek';
import { belly, hoses, teeth } from './mouth';
import { CHITIN_X } from './data/common';
import { LIFT, NECK, STUMP } from './data/head';
import { inv } from '../body/constants';
import { PEAK_ROOT } from './data/peak';
import { lowered, squash } from './squash';
import { KNEE_SPUR_AT } from './data/limbs';

/** Halfway up the tubes' roots on the chest joint (TUBES' first points): where they are lowered from. */
const TUBES_Y = 0.095;

/** A rigid piece made at the origin of its joint's frame, then only placed (store.ts). */
export type Make = (o: Out, at: Vec3, q: Quat) => void;
/**
 * A rigid piece of the xeno at a level of detail: its key in the store (all its vertices
 * depend on), how it is made, and whether it is `thin`, too fine for a shadow: left out of the
 * depth passes.
 */
export interface Part {
  key: string;
  make: Make;
  thin?: boolean;
}
export const parts: Part[][] = [];
/** Its chitin's vertices written to `o` from `from` on (the body's colour at -1) put on CHITIN. */
export const shell = (o: Out, from: number) => {
  const a = room(o, 0);
  for (let i = from; i < o.length; i += STRIDE) {
    if (a[i + 8] == -1 && [6, 7, 9].every((k, j) => Math.abs(a[i + k] - CHITIN_X[j]) < 1e-6)) {
      a[i + 8] = CHITIN;
    }
  }
};
/** The head joint's turn `q` with the head's pieces tilted LIFT radians face up about it. */
const lifted = (q: Quat) => mul(q, axis([1, 0, 0], LIFT));
/** The head joint at `a` turned `q`, moved NECK along its frame: where the head's pieces hang from. */
const raised = (a: Vec3, q: Quat) => turn(q, NECK as Vec3).map((v, i) => a[i] + v) as Vec3;
/** Its skull, its jaw and what hangs under them, on the head joint. */
const skullcap = (o: Out, j: Vec3, h: Quat, lod: number) => {
  const [from, a] = [o.length, raised(j, h)];
  const q = lifted(h);
  skull(o, a, q, lod);
  dome(o, a, q, lod);
  mottle(o, from, a, q);
  jaw(o, a, q, lod);
  folds(o, a, q, lod);
  belly(o, a, q, lod);
  // Far, where the fine piece is not drawn, its tubes' mass and its neck (hoses()).
  if (!lod) {
    hoses(o, a, q, lod);
  }
  grow(o, from, a, q);
};
/** The head cut off its neck (glory/trophy.ts): what is left of the neck's column under the jaw drawn up to a stump. */
const cutOff = (o: Out, from: number, a: Vec3, q: Quat) => {
  const { X, Z, UNDER, LEFT } = STUMP;
  const v = room(o, 0);
  for (let i = from; i < o.length; i += STRIDE) {
    const p = turn(inv(q), [v[i] - a[0], v[i + 1] - a[1], v[i + 2] - a[2]]);
    if (p[1] < UNDER && Math.abs(p[0]) < X && p[2] < Z) {
      const up = turn(q, [p[0], UNDER + (p[1] - UNDER) * LEFT, p[2]]);
      [v[i], v[i + 1], v[i + 2]] = [a[0] + up[0], a[1] + up[1], a[2] + up[2]];
    }
  }
};
/** The xeno's rigid pieces at `lod`, in PART's order; render.ts makes them all at the map's load. */
export const partsOf = (lod: number): Part[] =>
  (parts[lod] ??= (
    [
      {
        key: `xeno shin ${lod}`,
        make: (o, a, q) => {
          sinews(o, a, q, lod);
          heel(o, a, q, lod);
        },
      },
      {
        key: `xeno foot ${lod}`,
        make: (o, a, q) => {
          metatarsal(o, a, q, lod);
          footKeels(o, a, q, lod);
        },
      },
      // The left forefoot (PART.TOES), the right one last (PART.TOES_R): the big toes inside.
      { key: `xeno toes ${lod} -1`, make: (o, a, q) => toes(o, a, q, lod, -1) },
      {
        key: `xeno chest ${lod}`,
        make: (o, a, q) => {
          // Squashed onto its shorter trunk; the tubes and the spurs keep their shape, lowered
          // with their roots (XENO_TRUNK, squash.ts).
          const from = o.length;
          ribs(o, a, q, lod);
          clavicles(o, a, q, lod);
          squash(o, from, a, q);
          tubes(o, lowered(a, q, TUBES_Y), q, lod);
          peaks(o, lowered(a, q, PEAK_ROOT[1]), q);
        },
      },
      {
        key: `xeno elbow ${lod}`,
        make: (o, a, q) => {
          elbow(o, a, q, lod);
        },
      },
      {
        key: `xeno head ${lod}`,
        make: (o, j, h) => skullcap(o, j, h, lod),
      },
      {
        key: `xeno fine ${lod}`,
        make: (o, j, h) => {
          const [from, a] = [o.length, raised(j, h)];
          const q = lifted(h);
          teeth(o, a, q, lod);
          hoses(o, a, q, lod);
          grow(o, from, a, q);
        },
        thin: true,
      },
      ...[-1, 1].map(s => ({
        key: `xeno thigh ${lod} ${s}`,
        make: (o: Out, a: Vec3, q: Quat) => {
          // Stretched down its longer thigh (XENO_THIGH, squash.ts); the knee's spur moved down
          // to the knee, its shape kept.
          const from = o.length;
          thighPlates(o, a, q, lod, s);
          squash(o, from, a, q, XENO_THIGH);
          kneeKeel(o, lowered(a, q, KNEE_SPUR_AT[1], XENO_THIGH), q, lod);
          // No spike out of its outer top since 2026-12-12 (the user: the thigh's block itself
          // marks the hips; HIP_SPUR, 13 cm up and out, before).
        },
      })),
      {
        key: `xeno hips ${lod}`,
        // The plate over the lower belly (2026-12-12, the user: kept; the tubes down the groin
        // gone, the skin's own forms in their place, TRUNK_PELVIS).
        make: (o, a, q) => loin(o, a, q, lod),
      },
      { key: `xeno toes ${lod} 1`, make: (o, a, q) => toes(o, a, q, lod, 1) },
      {
        key: `xeno cut ${lod}`,
        make: (o, a, q) => {
          const from = o.length;
          skullcap(o, a, q, lod);
          cutOff(o, from, a, q);
        },
      },
    ] as Part[]
  ).map(({ make, ...rest }) => ({
    ...rest,
    make: (o: Out, a: Vec3, q: Quat) => {
      const from = o.length;
      make(o, a, q);
      shell(o, from);
    },
  })));
