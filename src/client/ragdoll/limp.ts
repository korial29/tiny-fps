// A runner put down goes limp: the ragdoll takes the body over from where it was last drawn, at
// the speed it moved as a whole, thrown the way the hit went as hard as the weapon throws
// (blows.ts). The keyed fall (gait's FALLS) is not played: its first tenth of a second turns the
// body so fast that, taken as the start's speed, it flung the body over its head. A limb or the
// head cut off (limbs.ts) leaves the ragdoll as it leaves the body, thrown by the same weapon, and
// the pieces meet the walls as the body does. The deaths that have their own staging (a glory
// kill, an execution, the bolt that fries him, the xeno's) keep it; but a xeno put down under a ceiling
// (xeno/hang/) lets go of it and falls as the others do.
import { ROLE } from '../../shared/kit';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Piece } from './limbs';
import type { Vec3 } from '../mesh';
import { JOINT as J, skeletonOf } from '../rig';
import { fried } from '../soldier/grasp';
import type { Runner } from '../soldier/types';
import { BLOW, fallOf, strike, take, wayOf } from './blows';
import type { Blow } from './blows';
import { around, collide } from './collide';
import { detach, ragdoll, step } from './create';
import { BOUNCE, EASED, HOLD, LATE, PIECE_R } from './data';
export { HOLD } from './data';

/** The joint each LIMB comes off at: the head's (eaten or burst too), a shoulder's, a hip's. */
const ROOT: Record<number, number> = {
  [LIMB.HEAD]: J.HEAD,
  [LIMB.ARM_L]: J.ARM_L,
  [LIMB.ARM_R]: J.ARM_R,
  [LIMB.LEG_L]: J.THIGH_L,
  [LIMB.LEG_R]: J.THIGH_R,
  [LIMB.EATEN]: J.HEAD,
  [LIMB.BURST]: J.HEAD,
};

/** Whether this death is the ragdoll's to play. */
const limpable = (r: Runner, p: PlayerState) =>
  (r.look?.role !== ROLE.XENO || !!r.fours?.hang?.limp) &&
  !r.slain &&
  !r.seat &&
  !r.mount &&
  !p.exec &&
  !(fried(p) > 0);

/** Moves the runner's ragdoll on `dt` seconds, starting it or dropping it as `p` goes down or up. */
export const limp = (r: Runner, p: PlayerState, dt: number, world?: World) => {
  const prev = r.prev;
  r.prev = r.s;
  if (!p.down) {
    r.limp = undefined;
    return;
  }
  const l = (r.limp ??= { t: 0 });
  l.t += dt;
  if (!l.rag && l.t >= HOLD && r.s && limpable(r, p)) {
    const s = r.s;
    // The speed of the whole body, its own swings left out: every joint starts with it.
    const v: Vec3 = [0, 0, 0];
    if (prev && dt > 0) {
      s.pos.forEach((x, j) =>
        x.forEach((t, i) => (v[i] += (t - prev.pos[j][i]) / dt / s.pos.length)),
      );
    }
    // No kick at the start: the killing weapon's throw along the shot is strike()'s, below,
    // which gives each part of the body its share and keeps it under THROWN.
    l.rag = ragdoll(
      s,
      s.pos.map(() => [...v] as Vec3),
      [0, 0, 0],
      // A xeno's bones are its own; the others' as their build has them.
      r.look?.role === ROLE.XENO ? skeletonOf(r.build ?? 0, true) : r.build,
    );
    l.rag.eased = r.fours?.hang?.limp ? EASED : undefined;
    // The Hunter's shred is told as his pistol's frag: it throws as hard as it tears.
    const b = take(p.id);
    l.told = !!b;
    l.blow = p.shred ? BLOW.SHRED : (b ?? fallOf(p.fell));
    strike(l.rag, wayOf(p.fell), l.blow);
  } else if (l.rag && !l.told && l.rag.age < LATE) {
    // The frag came after the body went limp: its weapon's throw in place of the fall's.
    const b = take(p.id);
    if (b && !p.shred) {
      l.told = true;
      strike(l.rag, wayOf(p.fell), fallOf(p.fell), -1);
      strike(l.rag, wayOf(p.fell), b);
      l.blow = b;
    }
  }
  const pieces = r.cut ? [r.cut, ...(r.rest ?? [])] : [];
  if (l.rag) {
    for (const c of pieces) {
      detach(l.rag, ROOT[c.limb] ?? J.HEAD);
    }
    if (r.arm) {
      detach(l.rag, ROOT[r.arm.limb]);
    }
  }
  if (pieces.length && l.blow && !l.thrown) {
    l.thrown = true;
    for (const c of pieces) {
      throwPiece(c, wayOf(p.fell), l.blow);
    }
  }
  if (world) {
    l.was ??= [];
    pieces.forEach((c, i) => {
      if (!c.eaten) {
        walled(c, (l.was![i] ??= [...c.p] as Vec3), world, p.y);
        l.was![i] = [...c.p] as Vec3;
      }
    });
  }
  if (l.rag) {
    step(l.rag, Math.min(dt, 0.05), world, p.y);
  }
};

/** Throws a piece cut off the way the hit went, as the weapon throws the part of the body it was. */
const throwPiece = (c: Piece, way: Vec3, b: Blow) => {
  const along =
    c.limb == LIMB.ARM_L || c.limb == LIMB.ARM_R
      ? b.arms
      : c.limb == LIMB.LEG_L || c.limb == LIMB.LEG_R
        ? Math.max(b.legs, b.hips)
        : b.trunk;
  c.v = [c.v[0] + way[0] * along, c.v[1] + b.up, c.v[2] + way[2] * along];
};

/**
 * Keeps a piece out of the walls (limbs.ts lets it fall onto floors only), from where it was last
 * frame: pushed back out, its speed into the wall turned back and spent.
 */
const walled = (c: Piece, was: Vec3, world: World, floor: number) => {
  const at: Vec3 = [...c.p] as Vec3;
  collide(c.p, was, PIECE_R, around(world, c.p, 1), world, floor);
  for (const i of [0, 2]) {
    if (c.p[i] != at[i] && Math.sign(c.p[i] - at[i]) != Math.sign(c.v[i])) {
      c.v[i] *= -BOUNCE;
    }
  }
  // Only the sides: the floor is limbs.ts's, which knows the piece's own shape.
  c.p[1] = at[1];
};
