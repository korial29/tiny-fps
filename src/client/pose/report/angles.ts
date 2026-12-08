// A solved pose read as a body's joint angles, degrees: each joint's movement in the anatomical
// terms its limits are given in (data.ts). Measured on the solved skeleton (positions and world
// frames), each joint relative to the bone it hangs from, so a lean or a turn of the whole body
// does not count. Conventions of the rig (rig.ts): rest standing, facing -z, x to the right, the
// hands' backs out (x toward the thumb's side mirrored), their thumbs -z, their fingers -y.
import { inv } from '../../body/constants';
import { arc } from '../../body/reach';
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, mul, turn } from '../../rig';
import type { Quat } from '../../rig';

/** A solved pose: every joint's world position and world rotation (solve()). */
export interface Solved {
  pos: Vec3[];
  rot: Quat[];
}

/** One joint angle: the joint ('knee.L'), its movement ('flex') and its value in degrees. */
export interface Reading {
  joint: string;
  dof: string;
  deg: number;
}

const D = 180 / Math.PI;
const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];
/** The foot's line at rest (ankle to toe joint, REST[TOE]), up from level: degrees. */
const REST_PITCH = Math.atan2(-0.04, 0.13) * D;

/** `v` (world) in the frame of joint `j`. */
const into = (s: Solved, j: number, v: Vec3): Vec3 => turn(inv(s.rot[j]), v);

/** The bone from joint `a` to joint `b`, unit, in the frame of joint `f`. */
const bone = (s: Solved, a: number, b: number, f: number): Vec3 =>
  unit(into(s, f, sub(s.pos[b], s.pos[a])));

/** The rotation of joint `j` in the frame of joint `f`. */
const local = (s: Solved, j: number, f: number): Quat => mul(inv(s.rot[f]), s.rot[j]);

/** `v` with its part along the unit `n` taken out. */
const flat = (v: Vec3, n: Vec3): Vec3 => {
  const k = dot(v, n);
  return [v[0] - k * n[0], v[1] - k * n[1], v[2] - k * n[2]];
};

/** The angle from `a` to `b` about the unit `n`, both seen square to it: -180 to 180 degrees. */
const about = (a: Vec3, b: Vec3, n: Vec3): number => {
  const [p, q] = [flat(a, n), flat(b, n)];
  return Math.atan2(dot(cross(p, q), n), dot(p, q)) * D;
};

/** The twist of `q` about the unit axis `a` (swing-twist split, the twist first): degrees. */
const twist = (q: Quat, a: Vec3): number => {
  let t = 2 * Math.atan2(q[0] * a[0] + q[1] * a[1] + q[2] * a[2], q[3]) * D;
  t = ((t + 540) % 360) - 180;
  return t;
};

const asin = (v: number) => Math.asin(Math.max(-1, Math.min(1, v))) * D;

/**
 * A hinge (the elbow, the knee): the bend from the bone `u` to the bone `f` and how far the plane
 * it bends in turns, about `u`, off the one the parent's frame puts it in. `hinge` is the axis a
 * forward bend turns about, in the world (the parent's frame's x, signed). Over 90 degrees off,
 * the joint bends the wrong way: the bend counts negative (hyperextension) and the plane is read
 * from the reversed axis.
 */
const hinge = (u: Vec3, f: Vec3, hinge: Vec3): [number, number] => {
  const bend = Math.acos(Math.max(-1, Math.min(1, dot(u, f)))) * D;
  if (bend < 2) {
    return [bend, 0];
  }
  const off = about(hinge, cross(u, f), u);
  return Math.abs(off) <= 90 ? [bend, off] : [-bend, off > 0 ? off - 180 : off + 180];
};

/**
 * Every joint angle of the pose. Sides: L then R; `side` is -1 on the left, 1 on the right.
 * `planes`: also the elbows' and the knees' `plane`, how far their bend leaves the parent bone's
 * frame. That is the rig's twist, which wrings the skin's crease, not an anatomy's limit: left out
 * unless asked for (the user, 2026-12-08: the report lists real defects only).
 */
export const measure = (s: Solved, planes = false): Reading[] => {
  const out: Reading[] = [];
  const put = (joint: string, dof: string, deg: number) => out.push({ joint, dof, deg });

  // The trunk (the spine and the chest on the pelvis) and the neck (the neck and the head on the
  // chest): bend forward positive, to the side, and the twist about the spine.
  for (const [name, top, base] of [
    ['trunk', J.CHEST, J.PELVIS],
    ['neck', J.HEAD, J.CHEST],
  ] as const) {
    const q = local(s, top, base);
    const up = turn(q, Y);
    put(name, 'flex', Math.atan2(-up[2], up[1]) * D);
    put(name, 'lateral', asin(up[0]));
    put(name, 'twist', twist(q, Y));
  }

  for (const side of [-1, 1]) {
    const k = side < 0 ? 'L' : 'R';
    const [cla, arm, fore, hand] =
      side < 0
        ? [J.CLAVICLE_L, J.ARM_L, J.FOREARM_L, J.HAND_L]
        : [J.CLAVICLE_R, J.ARM_R, J.FOREARM_R, J.HAND_R];
    const [thigh, shin, foot, toe] =
      side < 0
        ? [J.THIGH_L, J.SHIN_L, J.FOOT_L, J.TOE_L]
        : [J.THIGH_R, J.SHIN_R, J.FOOT_R, J.TOE_R];

    // The shoulder girdle: the collarbone up (elevation) and forward (protraction).
    const c = bone(s, cla, arm, J.CHEST);
    put(`clavicle.${k}`, 'elev', asin(c[1]));
    put(`clavicle.${k}`, 'protract', asin(-c[2]));

    // The shoulder, as the whole complex moves the upper arm on the chest: how far it goes back
    // behind the body, how far across the front, and its turn about itself, read from where the
    // forearm points once the elbow bends (external positive). The turn is measured from the
    // forearm's neutral, forward with the arm hanging, carried along by the least swing up to the
    // arm's line; it is not read with the arm overhead, where that swing has no sense.
    const h = bone(s, arm, fore, J.CHEST);
    const f = bone(s, fore, hand, J.CHEST);
    put(`shoulder.${k}`, 'back', asin(h[2]));
    put(`shoulder.${k}`, 'across', asin(-side * h[0]));

    // The elbow: flexion, and how far its bend leaves the plane the upper arm's frame gives it
    // (the skin's crease follows the frame: off it, the arm reads wrung).
    const xa = turn(s.rot[arm], X);
    const ua = unit(sub(s.pos[fore], s.pos[arm]));
    const fa = unit(sub(s.pos[hand], s.pos[fore]));
    const [ef, ep] = hinge(ua, fa, xa);
    put(`elbow.${k}`, 'flex', ef);
    if (planes && Math.abs(ef) > 20) {
      put(`elbow.${k}`, 'plane', ep);
    }
    if (ef > 25 && h[1] < 0.85) {
      const ref = turn(arc([0, -1, 0], h), [0, 0, -1]);
      put(`shoulder.${k}`, 'rotate', side * about(ref, f, h));
    }

    // The forearm's turn (pronation positive): the thumb about the forearm, from its neutral
    // square to the elbow's hinge, thumb forward with the arm at rest. The hinge is the one the
    // elbow bends about once it bends, whatever the upper arm's frame says (a turn of that frame
    // is the shoulder's rotation, or the plane above); the frame's x while the arm is straight.
    const hq = s.rot[hand];
    const thumb = turn(hq, [0, 0, -1]);
    const hingeAx = ef > 20 ? unit(cross(ua, fa)) : unit(flat(xa, fa));
    const neutral = cross(hingeAx, fa);
    put(`forearm.${k}`, 'pronate', -side * about(neutral, thumb, fa));

    // The wrist, as wrist.ts reads it: the forearm seen from the hand, toward the back of the hand
    // (extension positive) and toward the little finger (ulnar positive).
    const fing = turn(hq, [0, -1, 0]);
    const back = turn(hq, [side, 0, 0]);
    const up: Vec3 = [-fing[0], -fing[1], -fing[2]];
    const little = cross(back, up);
    const a = unit(sub(s.pos[fore], s.pos[hand]));
    put(`wrist.${k}`, 'extend', Math.atan2(dot(a, back), dot(a, up)) * D);
    put(`wrist.${k}`, 'ulnar', side * Math.atan2(dot(a, little), dot(a, up)) * D);

    // The hip: the thigh on the pelvis, forward (flexion) and out (abduction), and its turn
    // (external positive) read from the shin's line once the knee bends, as the shoulder's.
    const t = bone(s, thigh, shin, J.PELVIS);
    const sh = bone(s, shin, foot, J.PELVIS);
    put(`hip.${k}`, 'flex', Math.atan2(-t[2], -t[1]) * D);
    put(`hip.${k}`, 'abduct', asin(side * t[0]));

    // The knee: flexion (the shin back), and the plane off the thigh's frame as the elbow's.
    const xt = turn(s.rot[thigh], [-1, 0, 0]);
    const ut = unit(sub(s.pos[shin], s.pos[thigh]));
    const us = unit(sub(s.pos[foot], s.pos[shin]));
    const [kf, kp] = hinge(ut, us, xt);
    put(`knee.${k}`, 'flex', kf);
    if (planes && Math.abs(kf) > 20) {
      put(`knee.${k}`, 'plane', kp);
    }
    if (kf > 25 && t[1] < 0.85) {
      const ref = turn(arc([0, -1, 0], t), Z);
      put(`hip.${k}`, 'rotate', side * about(ref, sh, t));
    }

    // The ankle on the shin: the toes up (dorsiflexion positive) from the rest's line, and the sole
    // turned in (inversion positive).
    const d = bone(s, foot, toe, shin);
    put(`ankle.${k}`, 'dorsi', Math.atan2(d[1], -d[2]) * D - REST_PITCH);
    const xf = turn(local(s, foot, shin), X);
    put(`ankle.${k}`, 'invert', -side * asin(xf[1]));

    // The toes on the foot: up (extension) positive.
    const tq = turn(local(s, toe, foot), [0, 0, -1]);
    put(`toe.${k}`, 'extend', Math.atan2(tq[1], -tq[2]) * D);
  }
  return out;
};
