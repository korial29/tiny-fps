// The skins less a limb, or all of them, and the limbs alone: the mesh of pose.ts cut along its
// triangles' labels, each side closed by a glowing face.
import { LIMB } from '../../shared/types';
import { JOINT as J } from '../rig';
import { CAP } from './head';
import type { Skin } from './lofts';
import { bodied } from './pose';
import { kept, whole } from '../shape/slices';
import type { Slices } from '../shape/slices';

/** Triangles sorted between two pauses: about a millisecond. */
const SLICE = 1500;

/** Per LIMB the joint the centre of its cut face hangs on. */
export const ROOT = [0, J.NECK, J.CHEST, J.CHEST, J.PELVIS, J.PELVIS];

/**
 * The skin less a limb, and the limb alone. The edges of the limb's triangles whose other side is
 * the body's are the cut; a fan from one new vertex at its middle closes each side in CAP. Both keep
 * their triangles' labels, the caps the side's own, so the body less a limb can lose another.
 */
export const sever = (s: Skin, limb: number): Skin[] => whole(severing(s, limb));
/** sever(), in slices. */
export function* severing(s: Skin, limb: number): Slices<Skin[]> {
  const n = s.w.length;
  const [t, c, c2, cm, l]: number[][][] = [
    [[], []],
    [[], []],
    [[], []],
    [[], []],
    [[], []],
  ];
  const from: number[][] = [[], []];
  const [own, other] = [new Set<number>(), new Set<number>()];
  for (let i = 0; i < s.l!.length; i++) {
    if (i % SLICE == SLICE - 1) {
      yield;
    }
    const part = s.l![i];
    const k = +(part == limb);
    l[k].push(part);
    from[k].push(s.of ? s.of.k[i] : i);
    for (let e = 0; e < 3; e++) {
      t[k].push(s.t[i * 3 + e]);
      c[k].push(s.c[i * 3 + e]);
      c2[k].push(s.c2[i * 3 + e]);
      cm[k].push(s.cm[i * 3 + e]);
      [other, own][k].add((s.t[i * 3 + e] << 16) | s.t[i * 3 + ((e + 1) % 3)]);
    }
  }
  yield;
  const v = new Float32Array(n * 6 + 6);
  v.set(s.v);
  let m = 0;
  for (const e of own) {
    const [a, b] = [e >> 16, e & 65535];
    // The nose's base is open, buried in the face: no other side, no cut.
    if (other.has((b << 16) | a)) {
      t[0].push(a, b, n);
      t[1].push(b, a, n);
      l[0].push(0);
      l[1].push(limb);
      for (const k of [0, 1]) {
        from[k].push(-1);
        c[k].push(CAP, CAP, CAP);
        c2[k].push(0, 0, 0);
        cm[k].push(0, 0, 0);
      }
      for (let r = 0; r < 3; r++) {
        v[n * 6 + r] += s.v[a * 6 + r];
      }
      m++;
    }
  }
  for (let r = 0; r < 3; r++) {
    v[n * 6 + r] /= m;
  }
  v[n * 6 + 4] = 1;
  yield;
  const j = new Uint8Array([...s.j, ROOT[limb], ROOT[limb]]);
  const w = new Float32Array([...s.w, 0]);
  const o = new Float32Array([...s.o, 1]);
  const g = new Uint8Array([...s.g, 0]);
  // The man's mesh under another build's, with the cut's middle too.
  const u = s.u && new Float32Array(n * 6 + 6);
  u?.set(s.u!);
  u?.set(v.subarray(n * 6), n * 6);
  yield;
  return t.map((x, k) => ({
    v,
    o,
    j,
    w,
    g,
    b: s.b,
    u,
    of: { s: s.of?.s ?? s, k: Int32Array.from(from[k]) },
    m: s.m,
    t: new Uint16Array(x),
    l: new Uint8Array(l[k]),
    c: new Uint8Array(c[k]),
    c2: new Uint8Array(c2[k]),
    cm: new Float32Array(cm[k]),
  }));
}

export const parts: Skin[][] = [];
/**
 * The skin at a level of detail without the LIMB `limb`, then the limb alone, each closed by a
 * glowing cut face whose middle is the last vertex of the last triangle. Built once.
 */
export const cut = (lod: number, limb: number, build = 0) =>
  parts[(lod + 4 * build) * 8 + limb] ?? whole(cutting(lod, limb, build));
/** cut(), in slices. */
export const cutting = (lod: number, limb: number, build = 0): Slices<Skin[]> =>
  kept(parts, (lod + 4 * build) * 8 + limb, function* () {
    return yield* severing(yield* bodied(lod, build), limb);
  });

/** The LIMBs a shred takes off (PlayerState.shred), the head first. */
export const SHRED = [LIMB.HEAD, LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R] as const;
/** The skin `s` less every limb a shred takes, in slices. */
export function* shredding(s: Skin): Slices<Skin> {
  let left = s;
  for (const limb of SHRED) {
    left = (yield* severing(left, limb))[0];
  }
  return left;
}
const trunks: Skin[] = [];
/**
 * The skin at a level of detail without its head and four limbs, each stump closed by its own cut
 * face (sever() in turn); the limbs alone are cut()'s. Built once.
 */
export const trunk = (lod: number, build = 0) =>
  trunks[lod + 4 * build] ?? whole(shredded(lod, build));
/** trunk(), in slices. */
export const shredded = (lod: number, build = 0): Slices<Skin> =>
  kept(trunks, lod + 4 * build, function* () {
    return yield* shredding(yield* bodied(lod, build));
  });
