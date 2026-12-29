// An assault rifle round that wounds a xeno can burst an arm off it while it lives (the user, 2026-12-29:
// PlayerState.lost on one who is up). Changes no rule: the body and the swipes drawn alone tell it.
import { ARM_BURST } from '../constants/health';
import { roll } from '../blade';
import type { Flying } from '../plasma';
import { ARM } from '../protocol/arm';
import { burstOf } from '../survival/limbs';
import { LIMB } from '../types';
import type { Room } from '../room';
import type { Player } from './shared';

/** The ball `b` of the weapon `arm` has just hit `foe`, who had `hp` health before. */
export const maim = (room: Room, foe: Player, b: Flying, arm: number, hp: number): void => {
  const p = foe.state;
  const kit = room.kit(foe);
  const real = kit.xeno && !kit.crawler && !kit.zombie;
  if (!real || arm !== ARM.RIFLE || p.down || p.lost || p.hp >= hp) {
    return;
  }
  const limb = burstOf(p, b.x, b.y, b.z);
  if (
    (limb === LIMB.ARM_L || limb === LIMB.ARM_R) &&
    roll(room.ticks, b.by, b.id, foe.info.id, limb) < ARM_BURST
  ) {
    p.lost = limb;
  }
};
