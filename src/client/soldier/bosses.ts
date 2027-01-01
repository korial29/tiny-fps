// The capitals' bosses on their runners, a frame on: each one's fight as his own chunk plays it, and whom the Jarl holds.
import type { PlayerState } from '../../shared/types';
import { dreadKit } from '../dread/kit';
import { dreadOf, toldOf as machineTold } from '../dread/state';
import { jarlKit } from '../jarl/kit';
import { holderOf, jarlOf, toldOf } from '../jarl/state';
import { kazeKit } from '../kaze/kit';
import { kazeOf, toldOf as goddessTold } from '../kaze/state';
import { kit } from '../classes/kit';
import { rest, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { flinched } from './flinched';
import { recoil } from './halt';
import type { stance } from './stance';
import { HUNG } from './data/animate';
import type { Runner } from './types';

/** The Jarl's fight on his runner `r`, `dt` seconds on (jarl/acts/): nothing for anyone else. */
export const giant = (
  r: Runner,
  p: PlayerState,
  dt: number,
  crowd: readonly PlayerState[],
): void => {
  if (r.giant || jarlOf(p.id)) {
    r.giant =
      jarlOf(p.id) && toldOf()
        ? jarlKit.on?.(
            r.giant,
            p,
            dt,
            { doom: r.doom, fist: r.fist, maul: r.maul, fate: r.fate, killer: r.with, crowd },
            r.s,
          )
        : undefined;
  }
};

/** The Dreadnought's fight on its runner `r`, `dt` seconds on (dread/acts/): nothing for anyone else. */
export const machine = (
  r: Runner,
  p: PlayerState,
  dt: number,
  crowd: readonly PlayerState[],
): void => {
  if (r.machine || dreadOf(p.id)) {
    r.machine =
      dreadOf(p.id) && machineTold()
        ? dreadKit.on?.(r.machine, p, dt, {
            doom: r.doom,
            maul: r.maul,
            fate: r.fate,
            killer: r.with,
            crowd,
          })
        : undefined;
  }
};

/** Kazehime's fight on her runner `r`, `dt` seconds on (kaze/acts/): nothing for anyone else. */
export const goddess = (
  r: Runner,
  p: PlayerState,
  dt: number,
  crowd: readonly PlayerState[],
): void => {
  if (r.goddess || kazeOf(p.id)) {
    r.goddess =
      kazeOf(p.id) && goddessTold() ? kazeKit.on?.(r.goddess, p, dt, r.doom, crowd, r) : undefined;
  }
};

/** How much the Jarl's fist has of `r`, `dt` seconds on. */
export const hanging = (r: Runner, p: PlayerState, dt: number): void => {
  const by = p.down ? undefined : holderOf(p.id);
  if (by) {
    r.hung = { by, w: Math.min(1, (r.hung?.w ?? 0) + dt / HUNG[0]) };
  } else if (r.hung) {
    const w = r.hung.w - dt / HUNG[1];
    r.hung = w > 0 && !p.down ? { by: r.hung.by, w } : undefined;
  }
};

/** A pose with nothing in it, for one wholly laid over: shared, so frozen. */
export const BARE: Pose = Object.freeze({ ...rest(), rot: Object.freeze(rest().rot) as Quat[] });

/** The Jarl's (jarl/acts/): his whole body is his own, on his own bones, whatever he is at. */
export const giantAt = (r: Runner, g: NonNullable<Runner['giant']>): ReturnType<typeof stance> => {
  const { p } = r;
  // Dead, he lies where he fell: the boss does not sink away as one who comes back does.
  const sink = 0;
  let pose = jarlKit.pose!(g, [p.x, p.y, p.z], p.yaw, BARE);
  if (p.down) {
    pose = kit.xeno.topple(pose, g.m.t);
  } else {
    pose = r.flinch > 0 ? flinched(pose, r) : pose;
    pose = r.smote ? recoil(pose, r.smote) : pose;
  }
  const s = solve(pose);
  jarlKit.holds!(g, s, p.yaw);
  return { s, sink, yaw: pose.yaw, carry: undefined };
};
