// One frame of the combat (Combat.frame()): its stages, in order.
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import type { Zap } from '../../tesla/types';
import { arms } from '../../weapons/kit';
import type { CombatState } from '../state';
import type { View } from '../types';
import { otherFrame } from './others';
import { ownFrame, ownGone } from './own';
import { ownHot, ownShots } from './shots';
import { flight, forget, saberLocks } from './world';

/** The sounds, HUD, tracers and effects of what changed since the last frame, at `now` (ms). */
export const frameCombat = (
  s: CombatState,
  v: View | undefined,
  me: PlayerState | undefined,
  others: PlayerState[],
  keys: number,
  dt: number,
  now: number,
  back?: number,
) => {
  s.cues.advance(now, me ? [me, ...others] : others);
  s.tracer.update(dt);
  if (me) {
    ownFrame(s, me, keys, now, back);
  } else {
    ownGone(s);
  }
  const from: Vec3 | undefined = v ? ownShots(s, v, now) : undefined;
  // The muzzles charging: the own, and every other gun in hand.
  const hot: { p: Vec3; k: number }[] = [];
  ownHot(s, from, me, hot);
  s.pending = [];
  s.thrown = [];
  s.cuts = [];
  // The rail guns' bolts: the own from its muzzle, the others' from theirs.
  const zaps: Zap[] = [];
  if (from && me?.zapping && !(s.hunter(me.id) && me.railed)) {
    s.cues.zap(zaps, me, from, dt, now);
  }
  for (const p of others) {
    otherFrame(s, p, me, hot, zaps, dt, now);
  }
  s.leaps()?.(others);
  s.tracer.charging(hot);
  s.tracer.lightning(zaps);
  s.tracer.electrify(arms.victims(me ? [me, ...others] : others, zaps));
  saberLocks(s, me, others, dt);
  forget(s, others);
  s.claws.keep(me, others);
  flight(s, me, others, from, now);
};
