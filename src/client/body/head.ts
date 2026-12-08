import { JOINT as J, REST } from '../rig';
import type { Vec3 } from '../mesh';
import { NOSE } from './data/pose';
import { BEHIND, DROP } from './constants';
import { LEDGE_LOOK, NECK_SHARE, TILT_EASE, TILT_MOST } from './data/head';
import { ease, span } from '../shape/ease';
import { ledgeShare } from './ledge';
import type { BodyState } from './state';

/**
 * How far the head tilts for a look `down` radians below level: all of it at first, then easing
 * into TILT_MOST over TILT_EASE either side of it (a smooth stop, its slope going to 0).
 */
export const tiltOf = (down: number) => {
  const d = Math.max(0, down);
  const [a, b] = [TILT_MOST - TILT_EASE, TILT_MOST + TILT_EASE];
  return d < a ? d : d > b ? TILT_MOST : d - (d - a) ** 2 / (4 * TILT_EASE);
};

/** (forward, up) turned forward and down by `t` radians. */
const bow = ([f, u]: number[], t: number) => [
  f * Math.cos(t) + u * Math.sin(t),
  u * Math.cos(t) - f * Math.sin(t),
];

/**
 * Where the own head's tilt carries the eye from where the simulation has it, metres in the world:
 * the render camera goes there, and the own body stays where it stands (pose.ts takes it off). A
 * head looking down tilts, the neck bending at its foot and the head nodding at the skull's base,
 * so the eye comes forward and down over the chest and sees it whole (the user, 2026-12-08). By
 * the player's own look (its yaw and pitch, not the view's shakes): the camera and the body read
 * the same tilt between two updates. On a ledge (its hands on the top) the eye first comes from
 * behind the head onto the nose (LEDGE_LOOK), then tilts as on the ground. Nothing on a vault's
 * top, in a slide, a swim, on all fours or down, which keep the eye where it is.
 */
export const headOf = (st: BodyState): Vec3 => {
  const p = st.me;
  if (!p || p.down) {
    return [0, 0, 0];
  }
  const fours = st.xeno && st.clung ? st.fours.weight : 0;
  const ledge = st.gait.vault.on ? 0 : ledgeShare(st);
  const k = ((1 - st.w.plant) * (1 - fours) + ledge) * (1 - st.w.slide) * (1 - st.w.swim);
  const t = tiltOf(-p.pitch) * k;
  if (!t) {
    return [0, 0, 0];
  }
  // On a ledge pose.ts puts the nose BEHIND ahead of the eye and DROP over it: back onto it.
  const on = ledge * ease(span(-p.pitch, LEDGE_LOOK[0], LEDGE_LOOK[1]));
  // The eye from the neck's foot, (forward, up): up the neck to the skull's base, then the nose.
  const neck = REST[J.HEAD][1];
  const nose = [-NOSE[2], NOSE[1]];
  const head = bow([0, neck], NECK_SHARE * t);
  const eye = bow(nose, t);
  const [f, u] = [
    head[0] + eye[0] - nose[0] + BEHIND * on,
    head[1] + eye[1] - neck - nose[1] + DROP * on,
  ];
  return [-Math.sin(p.yaw) * f, u, -Math.cos(p.yaw) * f];
};
