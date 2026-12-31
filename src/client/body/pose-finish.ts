import { solve, JOINT as J } from '../rig';
import type { Quat } from '../rig';
import type { Vec3 } from '../mesh';
import { cradled, slapped } from './weapons';
import { swapHand } from './swap-hand';
import type { Pat } from './left-hand';
import type { BodyState } from './state';
import type { Pose } from '../rig';
import { SPRINT_SWAY } from './data/aim';
import { HELD } from './data/motion';
import { crossed } from '../duel/own';
import type { Hold } from '../duel/own';
import { braced } from '../gladius/motion/lock';
import { borneOwn } from '../gladius/motion/pose';
import { clamp } from '../../shared/maths/clamp';
import { THROWN, hookIn } from '../ninja/wind';
import { kit } from '../classes/kit';

/**
 * The end of the first-person pose, once both arms are placed: the held pieces that take the hands
 * (cradle, slap, bow, kusarigama, the ninja's throws), then the solved skeleton.
 */
export const finishPose = (
  st: BodyState,
  q: Pose,
  eye: Vec3,
  turn: (v: Vec3) => Vec3,
  [r, u, f]: [Vec3, Vec3, Vec3],
  pat: Pat,
) => {
  cradled(st, q, turn);
  slapped(st, q, turn, pat);
  swapHand(st, q, eye, turn, pat.free);
  // The ninja's yumi takes both hands (ninja/view.ts): nocking is no battery swap.
  st.bow =
    st.ninja && st.me && kit.ninja.bowIn(st.me)
      ? kit.ninja.bowView(q, st.me, eye, turn, st.target, st.hold, st.loosed, st.curls, {
          phase: st.gait.phase,
          amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
          clock: st.clock,
        })
      : undefined;
  if (st.bow) {
    [st.carried, st.pointing] = [undefined, 0];
  }
  // His kusarigama takes both hands, put away from there too.
  const hooked =
    st.ninja &&
    st.me &&
    (hookIn(st.me) || (st.gunKind == 2 && st.hold > HELD && (st.me.wield || st.me.fists)));
  st.hook = hooked
    ? kit.ninja.hookView(
        q,
        st.wind,
        st.reel,
        eye,
        turn,
        st.hold,
        {
          phase: st.gait.phase,
          amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
          clock: st.clock,
        },
        st.curls,
      )
    : undefined;
  // His weapon to throw low in the right fist (ninja/grip.ts), then his throws take the right arm
  // (ninja/throw.ts), from that hold and back to it, the hand open once the weapon has left it.
  const grip = st.ninja && st.me && !hooked ? kit.ninja.thrownOf(st.me, st.wind) : -1;
  if (grip >= 0) {
    const curl = kit.ninja.gripArm(
      q,
      grip,
      eye,
      turn,
      st.hold,
      {
        phase: st.gait.phase,
        amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint),
        clock: st.clock,
      },
      // The throw's time as its motion counts it (the release on the motion's own); a draw from
      // the sash settles by its own keys.
      st.wind.draw ? Infinity : st.wind.t - st.wind.release + (kit.ninja.OWN[grip]?.release ?? 0),
    );
    st.curls[1] += (curl - st.curls[1]) * st.hold;
  }
  const th = st.ninja && st.me ? kit.ninja.throwOf(st.me, st.wind, kit.ninja.OWN) : undefined;
  if (th) {
    kit.ninja.throwArm(q, th, eye, [r, u, f], st.hold);
    st.curls[1] +=
      (kit.ninja.OPEN_CURL - st.curls[1]) * kit.ninja.openOf(th.motion, th.since) * th.w * st.hold;
  }
  st.fan = 1;
  if (grip >= 0) {
    // The left hand open in a guard before the right wrist (ninja/guard.ts), drawn back through a
    // throw.
    const [curl, fan] = kit.ninja.guardLeft(
      q,
      eye,
      turn,
      st.hold,
      { phase: st.gait.phase, amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint), clock: st.clock },
      th ? kit.ninja.counterOf(th.motion, th.since) : 0,
      ((sr: ReturnType<typeof solve>): [Vec3, Quat] => [sr.pos[J.HAND_R], sr.rot[J.HAND_R]])(
        solve(q),
      ),
      grip == THROWN.SHURIKEN ? undefined : kit.ninja.looseOf(th),
    );
    st.curls[0] += (curl - st.curls[0]) * st.hold;
    st.fan = 1 + (fan - 1) * st.hold;
  }
  const b = st.bout;
  if (b && b.w > 0) {
    // The marine's sabre and shield; in a saber lock the blade is where the foe's meets it.
    const by =
      st.clinch.w > 0
        ? (axes: Vec3[], from: Hold) => ({
            ...crossed(st.clinch, axes, from),
            braced: braced(st.clinch, b),
          })
        : undefined;
    const yaw = Math.atan2(-f[0], -f[2]);
    Object.assign(q, borneOwn(q, b, eye, yaw, Math.asin(clamp(f[1], -1, 1)), by));
    st.curls.forEach((c, i) => (st.curls[i] = c + (b.curls[i] - c) * b.w));
  }
  if (st.laid) {
    // A glory kill's own body (glory/), over whatever the hands were at.
    Object.assign(q, st.laid.pose(q));
    st.curls.forEach((c, i) => (st.curls[i] = c + (st.laid!.curls[i] - c) * st.laid!.w));
  }
  return solve(q);
};
