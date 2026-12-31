// The lost squad on the finds (docs/CAVES.md): a marine lies on each, the game's own body gone limp (ragdoll/), in the
// poses of poses.ts, drawn as any runner down is and near the eye alone; what he carries stands beside him until it is
// taken, the body stays. Asked each frame by render/fill.ts (Decor.laid).
import { FOUND, isWeapon } from '../../../shared/caves/data';
import { has } from '../../../shared/caves/state';
import type { CavesWire } from '../../../shared/caves/state';
import type { Find } from '../../../shared/caves/types';
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { GLOW, glow, ring } from '../../flag/flag';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Rag } from '../../ragdoll/create';
import { cell, kit, rackWeapon, RACK_RGB } from '../../render/props';
import type { RackSet } from '../../render/props';
import type { Pieces } from '../../render/store';
import { RESTS, axis, mul, turn } from '../../rig';
import type { Runner } from '../../soldier/types';
import type { Out } from '../../verts';
import { arms } from '../../weapons/kit';
import { FALLEN } from '../../guards/state';
import { ARMS, BODY, GUARD, ITEM, LAIN, MEN, PRIZE, THIRD } from './data';
import { POSES } from './poses';
import { awaits, layPrize } from './prize';

/** The place beside the body of the find `i` where what he carries stands. */
export const besideOf = ({ at, yaw }: Find, i: number): Vec3 => {
  const [x, z] = LAIN[i].item;
  const [a, , c] = turn(axis([0, 1, 0], yaw), [x, 0, z]);
  return [at[0] + a, at[1], at[2] + c];
};

/** The body on the find `i`: a runner down, limp and at rest. */
const manOf = (f: Find, i: number): Runner => {
  const { pose, man, sat } = LAIN[i];
  const { hips, rot } = POSES[pose];
  const { build, ...look } = MEN[man];
  const at: Vec3 = sat ? [sat[0], f.at[1], sat[1]] : f.at;
  const yaw = sat?.[2] ?? f.yaw;
  const p: PlayerState = {
    ...STILL,
    ...{
      id: man === GUARD ? FALLEN : BODY.id - i,
      x: at[0],
      y: at[1],
      z: at[2],
      vy: 0,
      yaw,
      pitch: 0,
      ground: true,
    },
    fists: true,
    down: DOWN_TICKS,
  };
  const r = arms.createRunner(p, undefined, build, look, true, true);
  const Y = axis([0, 1, 0], yaw);
  const h = turn(Y, hips);
  const x: Vec3[] = [[at[0] + h[0], at[1] + h[1] + BODY.up, at[2] + h[2]]];
  // At rest for good: what the ragdoll of a body long down has left to be read (posed()).
  r.limp = {
    t: 0,
    rag: { x, rot: rot.map((q, j) => (j ? q : mul(Y, q))), rest: RESTS[build] } as unknown as Rag,
  };
  return r;
};

/** Whether the find `i` is there: a weapon until it is found, the third once it is offered alone, a pack until it is taken this life. */
export const there = ({ kind }: Find, i: number, now: CavesWire | undefined): boolean =>
  !now ||
  (isWeapon(kind)
    ? !(now.found & FOUND[kind]) && (kind !== 'third' || now.offered)
    : !has(now.taken, i));

/** What draws them, made once a match; with `only`, that one alone (cast/bodies.ts). */
export const createDead = (finds: readonly Find[], only?: number) => {
  const men: (Runner | undefined)[] = [];
  const beside = finds.map(besideOf);
  return (
    out: Out,
    pieces: Pieces,
    eye: Vec3,
    t: number,
    now: CavesWire | undefined,
    set: RackSet = 'gear',
  ): void => {
    awaits(now, t);
    finds.forEach((f, i) => {
      if (only !== undefined && i !== only) {
        return;
      }
      const d = Math.hypot(...f.at.map((v, k) => v - eye[k]));
      if (d < BODY.far) {
        const lod = d < BODY.close ? 3 : +(d < BODY.near);
        arms.soldier(out, (men[i] ??= manOf(f, i)), BODY.color, lod, false, true, pieces);
      }
      if (d > (f.kind === 'third' ? THIRD.far : ITEM.far) || !there(f, i, now)) {
        return;
      }
      const at = beside[i];
      if (f.kind === 'health') {
        kit(out, at, t);
      } else if (f.kind === 'ammo') {
        // The Hunter's second weapon here is his wrist laser: its cartridges on the pack.
        cell(out, at, t, set, true);
      } else if (f.kind === 'third') {
        layPrize(out, pieces, at, t, set);
      } else {
        const look = f.kind === 'second' ? PRIZE : { ...ITEM, size: 1 };
        const from = out.length;
        ring(out, [at[0], at[1] + ITEM.ring, at[2]], look.r - ITEM.wide, look.r, RACK_RGB);
        glow(out, from, look.glow * GLOW * (0.7 + 0.3 * Math.sin(t * 2.5)));
        const [kind, from2] = ARMS[set === 'none' ? 'gear' : set][f.kind];
        const over: Vec3 = [at[0], at[1] + look.up + 0.04 * Math.sin(t * 2), at[2]];
        if (kind === 'katana') {
          const ax = basis(t * 0.8, 0);
          arms.sword(out, over.map((v, k) => v - ax[2][k] * 0.42) as Vec3, ax, 0, t);
        } else {
          pieces.push({
            m: rackWeapon(kind, from2),
            q: [0, Math.sin(t * 0.4), 0, Math.cos(t * 0.4)],
            t: over,
            k: look.size * (from2 === 'gear' ? (kind === 3 ? 1.2 : 1.5) : 1),
          });
        }
      }
    });
  };
};
