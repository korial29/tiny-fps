// The repeating crossbow in the ninja's hands (the user, 2026-12-31), held as the laser rifle is
// (kindOf() 3): its body, its string that snaps at each shot and is hauled back, the next bolt of
// energy lit on it (swap/string.ts), and its magazine, which the left hand takes out, throws down and
// brings new through a reload (swap/hand.ts), on its own moments (swap/data.ts STEPS).
import type { PlayerState } from '../../../shared/types';
import { drop } from '../../gun/drops';
import { axes, grip } from '../../gun/reload';
import { dot, place, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Pieces } from '../../render/store';
import type { Quat } from '../../rig';
import { once } from '../../shape/cache';
import type { Lod } from '../../shape/cache';
import type { Out } from '../../verts';
import { CROSSBOW_WELL } from './hold';
import { MUZZLE, NOCK, crossbow, crossbowMag, quarrel, strung, unstrung } from './model';
import { NOCK_F, REST_F } from './data';
import { STEPS, TOSS } from './swap/data';
import { batteryAt } from './swap/hand';
import { strungOf } from './swap/string';

/** The gun's kind it is held as. */
const KIND = 3;

/** The point `m` of the crossbow's model, held at `at` along `ax`, `k` times its size. */
const on = (at: Vec3, [r, u, f]: Vec3[], m: readonly number[], k: number) =>
  at.map((v, i) => v + k * (r[i] * m[0] + u[i] * m[1] - f[i] * m[2])) as Vec3;

/** Where a bolt leaves it, its grip at `at` and its axes `ax` (gun/reload.ts grip(), axes()). */
export const crossbowMouth = (at: Vec3, ax: Vec3[], k = 1): Vec3 => on(at, ax, MUZZLE, k);

/** The battery's foot and axes at `swap` of a reload, as the left hand has it (gun/reload.ts loadFrame()). */
const well = (at: Vec3, ax: Vec3[], swap: number, k: number): [Vec3, Vec3[]] => {
  const [foot, [r, up, ahead]] = batteryAt(at, ax, swap, k);
  return [foot, [r, ahead.map(v => -v) as Vec3, up]];
};

/**
 * The magazine's frame at `swap` of a reload (-1 none): the crossbow's own, out of its well (swap/hand.ts), or as the hand has it (`carry`); undefined while no hand shows it.
 */
const magazineAt = (
  at: Vec3,
  ax: Vec3[],
  swap: number,
  k: number,
  carry?: [Vec3, Vec3[]],
): [Vec3, Vec3[]] | undefined => {
  if (swap < 0) {
    return [at, ax];
  }
  const { pulled, brought } = STEPS;
  const to = swap >= pulled && swap < brought ? carry : well(at, ax, swap, k);
  if (!to) {
    return undefined;
  }
  const [foot, was] = well(at, ax, -1, k);
  const moved = (v: Vec3) =>
    [0, 1, 2].map(i => was.reduce((s, a, n) => s + dot(a, v) * to[1][n][i], 0)) as Vec3;
  const off = moved(sub(at, foot));
  return [to[0].map((v, i) => v + off[i]) as Vec3, ax.map(moved)];
};

/** What the hand's holder knows of it: the reload under way, where the left hand has the magazine, the pieces kept on the GPU. */
export interface Drawn {
  swap?: number;
  carry?: [Vec3, Vec3[]];
  list?: Pieces;
  /** Whose it is, his speed and the floor under him: his old magazine is thrown down once, as he lets it go. */
  from?: { id: number; vel: Vec3; floor: number };
}

/** The magazine by itself, its foot at the origin and standing along -z, as gun/drops.ts takes a battery. */
const spent = () =>
  once('crossbow spent', () => {
    const [f, y] = CROSSBOW_WELL;
    const out: number[] = [];
    place(
      out,
      crossbowMag(1),
      [0, f, y],
      [
        [1, 0, 0],
        [0, 0, -1],
        [0, -1, 0],
      ],
      [0, 0, 0],
      1,
    );
    return out;
  });

/** What each player's hand last carried of his old magazine, until he lets it go. */
const old = new Map<number, [Vec3, Vec3[]]>();

/**
 * Throws down the old magazine of `from` as the swap passes its release, from where the hand had it:
 * given back that frame, to be drawn there still, as the drops of a frame are drawn before the arms.
 */
const toss = (
  { id, vel, floor }: NonNullable<Drawn['from']>,
  swap: number,
  carry: Drawn['carry'],
): Drawn['carry'] => {
  const { pulled, release } = STEPS;
  if (swap >= pulled && swap < release && carry) {
    old.set(id, carry);
    return undefined;
  }
  const was = old.get(id);
  if (was) {
    old.delete(id);
    if (swap >= release) {
      const [foot, ax] = was;
      const [down, out, spin] = TOSS;
      const v = vel.map((s, i) => s - (i == 1 ? down : 0) - out * ax[2][i]) as Vec3;
      drop(spent(), foot, ax, v, ax[0].map(a => a * spin) as Vec3, floor);
      return was;
    }
  }
  return undefined;
};

/** Appends the crossbow of `p` for the right hand at `pos` turned by `q`, `k` times its size. */
export const heldCrossbow = (
  out: Out,
  pos: Vec3,
  q: Quat,
  lod: Lod,
  p: Pick<PlayerState, 'rockets' | 'cool' | 'reload'>,
  k = 1,
  { swap = -1, carry, list, from }: Drawn = {},
) => {
  const [at, ax] = [grip(pos, q, KIND), axes(q, KIND)];
  const [string, bolt] = strungOf(p, swap);
  const loose = from && toss(from, swap, carry);
  /** A piece in the crossbow's frame: in the store, or where there is none, among the frame's vertices. */
  const put = (key: string, model: number[]) => {
    if (list && model.length) {
      const m = mesh(key, o => place(o, model, ORIGIN, axes(ID, KIND), [0, 0, 0], 1));
      list.push({ m, q, t: at, k });
    } else {
      place(out, model, at, ax, [0, 0, 0], k);
    }
  };
  put(`crossbow ${lod}`, unstrung(lod));
  place(out, strung(string), at, ax, [0, 0, 0], k);
  if (swap < 0) {
    put(`crossbow magazine ${lod}`, crossbowMag(lod));
  } else {
    const moved = magazineAt(at, ax, swap, k, carry ?? loose);
    if (moved) {
      place(out, crossbowMag(lod), ...moved, [0, 0, 0], k);
    }
  }
  if (bolt > 0.02) {
    // It lights from its tail, against the string, up the rail.
    const tail: Vec3 = [NOCK[0], NOCK[1], NOCK[2] - (REST_F - NOCK_F) * (1 - Math.min(string, 1))];
    place(out, quarrel(lod), on(at, ax, tail, k), ax, [0, 0, 0], [k, k, k * bolt]);
  }
};

/** The whole of it at rest in its own frame: over its rack (render/props.ts). */
export const crossbowWhole = (lod: Lod): number[] => [...crossbow(lod, false), ...crossbowMag(lod)];
