// A red held up by the Jarl (docs/JARL.md "Grab"): the step the host and his own client both run in
// place of the physics', from the wire's own values (JarlState.held): the same float32 on both sides.
// He looks round him, and that is all: no move, no weapon.
import { MAX_PITCH } from '../../constants/core';
import { f32, norm } from '../../physics/maths';
import { enter } from '../../physics/state';
import { unload } from '../../rocket/trigger';
import { KEY, MODE } from '../../types';
import type { BossState, Held, Input, PlayerState } from '../../types';

/** Where the Jarl holds player `id`, undefined when he does not. */
export const heldBy = (boss: BossState | undefined, id: number | undefined): Held | undefined => {
  const held = boss?.jarl?.held;
  return held && held.id === id ? held : undefined;
};

/** One input of `p` while he hangs at `at`. */
export const grasp = (
  p: PlayerState,
  i: Pick<Input, 'yaw' | 'pitch' | 'keys'>,
  at: Pick<Held, 'x' | 'y' | 'z'>,
): void => {
  p.yaw = norm(i.yaw);
  p.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, i.pitch));
  p.held = i.keys & (KEY.JUMP | KEY.DASH | KEY.USE);
  [p.x, p.y, p.z] = [f32(at.x), f32(at.y), f32(at.z)];
  [p.vx, p.vy, p.vz] = [0, 0, 0];
  if (p.mode !== MODE.AIR) {
    enter(p, MODE.AIR);
  }
  [p.ground, p.ev, p.fall] = [false, 0, 0];
  [p.stun, p.daze, p.swing, p.charge, p.coyote, p.buffer] = [0, 0, 0, 0, 0, 0];
  unload(p);
};
