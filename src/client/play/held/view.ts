// The own view of a red the Jarl holds up by the throat (docs/JARL.md "Grab"): the camera on the end
// of the drawn arm rather than at the simulation's still point, so that the fist, its forearm and
// his face stay in the view, swaying a little as he hangs. The look stays the player's own, within a
// cone of the face; the turn into it is the player's look itself (`ctl`), so nothing is given back
// as he falls. Pure, no DOM.
import { TICK_HZ } from '../../../shared/constants/core';
import { GRAB } from '../../../shared/boss/jarl/data';
import { clamp } from '../../../shared/maths/clamp';
import { drift, knock } from '../../dictator/acts/life';
import { damp } from '../../gait/spring';
import type { Stood } from '../../jarl/state';
import type { Vec3 } from '../../mesh';
import { EASE, EYE, FACE, JOLT, LOOK, MOST, SWAY } from './data';

/** What the held view adds to the eye, metres in the world, and to the roll. */
export interface HeldView {
  off: Vec3;
  roll: number;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** How far to turn a look `off` its middle back this frame, faster past `most`. */
const back = (off: number, most: number, dt: number): number => {
  const within = clamp(off, -most, most);
  const by =
    (off - within) * (1 - Math.exp(-LOOK.ease * dt)) + within * (1 - Math.exp(-LOOK.draw * dt));
  return -clamp(by, -LOOK.most * dt, LOOK.most * dt);
};

export const createHeldView = () => {
  /** The eye's way from the simulation's and the roll, each with its speed (damp()). */
  const s = [0, 0, 0, 0, 0, 0, 0, 0];
  return {
    /** `dt` seconds on: the fist that holds him, if any (jarl/state.ts holderOf()), the Jarl's feet, the simulation's eye, the look, which it turns. */
    frame(
      by: Stood | undefined,
      feet: { x: number; y: number; z: number } | undefined,
      eye: Vec3,
      ctl: { yaw: number; pitch: number },
      dt: number,
      seed = 0,
    ): HeldView {
      let to = [0, 0, 0, 0];
      if (by && feet) {
        const { t } = by;
        const D = (c: number, rate: number) => drift(t + seed * 5.1, 240 + c, rate);
        const every = GRAB.every / TICK_HZ;
        const jolt = knock(t, Math.max(1, Math.floor(t / every)) * every, 0.5, 2.1);
        // Away from him, and across.
        const [ax, az] = [-Math.sin(by.yaw), -Math.cos(by.yaw)];
        const [on, side] = [EYE.back + SWAY.ahead * D(0, 0.7), SWAY.side * D(1, 0.55)];
        to = [
          by.grip[0] + ax * on - az * side - eye[0],
          by.grip[1] + EYE.up + SWAY.up * D(2, 0.8) - JOLT.down * jolt - eye[1],
          by.grip[2] + az * on + ax * side - eye[2],
          SWAY.roll * D(3, 0.45) + JOLT.roll * jolt,
        ];
        const far = Math.hypot(to[0], to[1], to[2]);
        if (far > MOST) {
          to = to.map((v, i) => (i < 3 ? (v * MOST) / far : v));
        }
        const at = [0, 1, 2].map(i => eye[i] + s[2 * i]);
        const flat = Math.max(0.3, Math.hypot(feet.x - at[0], feet.z - at[2]));
        const pitch = Math.atan2(feet.y + FACE.up - FACE.under - at[1], flat);
        ctl.yaw += back(wrap(ctl.yaw - by.yaw - Math.PI), LOOK.yaw, dt);
        ctl.pitch += back(ctl.pitch - pitch, LOOK.pitch, dt);
      }
      const w = by ? EASE.in : EASE.out;
      const [x, y, z, roll] = to.map((v, i) => damp(s, 2 * i, v, w, dt));
      return { off: [x, y, z], roll };
    },
  };
};
