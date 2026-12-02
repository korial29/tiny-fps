// A runner put down goes limp: the ragdoll takes the body over from where it was last drawn, at
// the speed it moved as a whole, thrown the way the hit went. The keyed fall (gait's FALLS) is not
// played: its first tenth of a second turns the body so fast that, taken as the start's speed, it
// flung the body over its head. The deaths that have their own staging (a glory kill, an execution, a limb or a
// head cut off, the bolt that fries him, the xenomorph's) keep it.
import { ROLE } from '../../shared/kit';
import { FALL } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { fried } from '../soldier/grasp';
import type { Runner } from '../soldier/types';
import { ragdoll, step } from './create';

/** Seconds down before the body goes limp. */
export const HOLD = 0;
/** How hard a shot and a blow throw the body, m/s along the hit, and up. */
const THROW: Record<number, [number, number]> = {
  [FALL.SHOT]: [3, 0.8],
  [FALL.STRUCK]: [2.5, 1],
};

/** Whether this death is the ragdoll's to play. */
const limpable = (r: Runner, p: PlayerState) =>
  r.look?.role !== ROLE.XENO &&
  !r.slain &&
  !r.cut &&
  !r.rest?.length &&
  !p.shred &&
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
    const [push, up] = (p.fell !== undefined && THROW[p.fell >> 5]) || [0, 0];
    const a = (((p.fell ?? 0) & 31) * Math.PI) / 16;
    const kick: Vec3 = [-Math.sin(a) * push, up, -Math.cos(a) * push];
    l.rag = ragdoll(
      s,
      s.pos.map(() => [...v] as Vec3),
      kick,
      r.build,
    );
  }
  if (l.rag) {
    step(l.rag, Math.min(dt, 0.05), world, p.y);
  }
};
