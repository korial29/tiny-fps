import { solve, JOINT as J } from '../rig';
import type { Quat } from '../rig';
import type { Vec3 } from '../mesh';
import { sub } from '../mesh';
import { counterOf, throwArm, throwOf, thrownOf } from '../ninja/throw';
import { looseOf, guardLeft } from '../ninja/guard';
import { OWN, gripArm, openOf } from '../ninja/grip';
import { bowIn, bowView } from '../ninja/view';
import { hookIn, hookView } from '../ninja/kusarigama/view';
import { cradled, slapped } from './weapons';
import type { BodyState } from './state';
import type { Pose } from '../rig';
import { SPRINT_SWAY } from './data/aim';
import { HELD } from './data/motion';
import { OPEN_CURL } from '../ninja/data/grip';
import { THROWN } from '../ninja/wind';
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
  view: (v: Vec3) => Vec3,
  [r, u, f]: [Vec3, Vec3, Vec3],
  pat: { w: number; tap: number },
) => {
  cradled(st, q, turn);
  slapped(st, q, turn, pat);
  // The ninja's yumi takes both hands (ninja/view.ts): nocking is no battery swap.
  st.bow =
    st.ninja && st.me && bowIn(st.me)
      ? bowView(q, st.me, eye, turn, st.target, st.hold, st.loosed, st.curls, {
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
    ? hookView(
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
  const grip = st.ninja && st.me && !hooked ? thrownOf(st.me, st.wind) : -1;
  if (grip >= 0) {
    const curl = gripArm(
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
      // The throw's time as its motion counts it (the release on the motion's own).
      st.wind.t - st.wind.release + (OWN[grip]?.release ?? 0),
    );
    st.curls[1] += (curl - st.curls[1]) * st.hold;
  }
  const th = st.ninja && st.me ? throwOf(st.me, st.wind, OWN) : undefined;
  if (th) {
    throwArm(q, th, eye, [r, u, f], st.hold);
    st.curls[1] += (OPEN_CURL - st.curls[1]) * openOf(th.motion, th.since) * th.w * st.hold;
  }
  st.fan = 1;
  if (grip >= 0) {
    // The left hand open in a guard before the right wrist (ninja/guard.ts), drawn back through a
    // throw.
    const [curl, fan] = guardLeft(
      q,
      eye,
      turn,
      st.hold,
      { phase: st.gait.phase, amp: st.w.amp * (1 + SPRINT_SWAY * st.w.sprint), clock: st.clock },
      th ? counterOf(th.motion, th.since) : 0,
      ((sr: ReturnType<typeof solve>): [Vec3, Quat] => [sr.pos[J.HAND_R], sr.rot[J.HAND_R]])(
        solve(q),
      ),
      grip == THROWN.SHURIKEN ? undefined : looseOf(th),
    );
    st.curls[0] += (curl - st.curls[0]) * st.hold;
    st.fan = 1 + (fan - 1) * st.hold;
  }
  const posed = solve(q);
  st.wristMuzzle = st.repeating
    ? view(
        sub(kit.hunter.repeaterMuzzle(posed.pos[J.HAND_R], posed.rot[J.FOREARM_R], st.raised), eye),
      )
    : undefined;
  return posed;
};
