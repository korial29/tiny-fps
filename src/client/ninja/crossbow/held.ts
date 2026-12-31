// The repeating crossbow in the ninja's hands (the user, 2026-12-31), held as the laser rifle is
// (kindOf() 3): its body, its string back with a bolt of energy on it while it is ready to shoot, and
// its magazine, which the left hand takes out and brings new through a reload, on the rifle's own
// moments (gun/data/reload.ts RIFLE_STEPS).
import { CROSSBOW_COOL } from '../../../shared/crossbow/constants';
import type { PlayerState } from '../../../shared/types';
import { axes, grip, loadFrame, stepsOf } from '../../gun/reload';
import { dot, place, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ID, ORIGIN, mesh } from '../../render/store';
import type { Pieces } from '../../render/store';
import type { Quat } from '../../rig';
import type { Lod } from '../../shape/cache';
import type { Out } from '../../verts';
import { CROSSBOW_WELL } from './hold';
import { MUZZLE, NOCK, crossbow, crossbowMag, quarrel } from './model';

/** The gun's kind it is held as. */
const KIND = 3;

/** Whether its string is back, a bolt on it: loaded, and past half the wait from the last bolt. */
export const cockedOf = (p: Pick<PlayerState, 'tubes' | 'cool' | 'reload'>): boolean =>
  !p.reload && !!p.tubes && (p.cool ?? 0) <= CROSSBOW_COOL / 2;

/** The point `m` of the crossbow's model, held at `at` along `ax`, `k` times its size. */
const on = (at: Vec3, [r, u, f]: Vec3[], m: readonly number[], k: number) =>
  at.map((v, i) => v + k * (r[i] * m[0] + u[i] * m[1] - f[i] * m[2])) as Vec3;

/** Where a bolt leaves it, its grip at `at` and its axes `ax` (gun/reload.ts grip(), axes()). */
export const crossbowMouth = (at: Vec3, ax: Vec3[], k = 1): Vec3 => on(at, ax, MUZZLE, k);

/** The battery's foot and axes at `swap` of a reload, as the left hand has it. */
const well = (at: Vec3, ax: Vec3[], swap: number, k: number) =>
  loadFrame(at, ax, KIND, swap, k, 0, 0, undefined, CROSSBOW_WELL);

/**
 * The magazine's frame at `swap` of a reload (-1 none): the crossbow's own, moved as the rifle's cell
 * is from its well, or as the hand has it (`carry`); undefined while no hand shows it.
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
  const { pulled = 0, brought } = stepsOf(KIND);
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
}

/** Appends the crossbow of `p` for the right hand at `pos` turned by `q`, `k` times its size. */
export const heldCrossbow = (
  out: Out,
  pos: Vec3,
  q: Quat,
  lod: Lod,
  p: Pick<PlayerState, 'tubes' | 'cool' | 'reload'>,
  k = 1,
  { swap = -1, carry, list }: Drawn = {},
) => {
  const [at, ax] = [grip(pos, q, KIND), axes(q, KIND)];
  const cocked = cockedOf(p);
  /** A piece in the crossbow's frame: in the store, or where there is none, among the frame's vertices. */
  const put = (key: string, model: number[]) => {
    if (list && model.length) {
      const m = mesh(key, o => place(o, model, ORIGIN, axes(ID, KIND), [0, 0, 0], 1));
      list.push({ m, q, t: at, k });
    } else {
      place(out, model, at, ax, [0, 0, 0], k);
    }
  };
  put(`crossbow ${lod} ${+cocked}`, crossbow(lod, cocked));
  if (swap < 0) {
    put(`crossbow magazine ${lod}`, crossbowMag(lod));
  } else {
    const moved = magazineAt(at, ax, swap, k, carry);
    if (moved) {
      place(out, crossbowMag(lod), ...moved, [0, 0, 0], k);
    }
  }
  if (cocked) {
    place(out, quarrel(lod), on(at, ax, NOCK, k), ax, [0, 0, 0], k);
  }
};

/** The whole of it at rest in its own frame: over its rack (render/props.ts). */
export const crossbowWhole = (lod: Lod): number[] => [...crossbow(lod, false), ...crossbowMag(lod)];
