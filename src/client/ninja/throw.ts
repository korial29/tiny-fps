// The ninja's throws (the user, 2026-12-01), in his own view and as the others see him: one motion
// per weapon, the right hand's path keyed on the seconds since the shot, so it needs nothing on
// the wire.
// - the shuriken: a flat backhand flick of the wrist across the chest, one per shuriken;
// - the bo-shuriken: a short overhand snap from beside the ear, one per spike of the volley;
// - the kunai: a full overhand throw, cocked behind the head, whipped forward, followed down;
// - the smoke bomb (G with the kunai): an underhand toss, swung back low then up to the chest.
// A throw that starts before the last has settled fades in from it, so a stream does not pop.
import { NADE_COOL } from '../../shared/constants';
import type { PlayerState } from '../../shared/types';
import { wield } from '../body/wield';
import { ease, span } from '../gun';
import { add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve } from '../rig';
import type { Pose } from '../rig';

/** A key of a throw: its time (s), the hand (right, up, forward from the eye, m), its pole. */
type Key = [number, Vec3, Vec3];

interface Motion {
  keys: Key[];
  /** Seconds to take the hand from its hold, and when it gives it back and has it back. */
  in: number;
  out: [number, number];
  /** When the weapon leaves the hand. */
  release: number;
  /** Seconds a new throw takes to fade in from the last. */
  fade: number;
}

/** The weapons thrown: as gun.ts names the hand's slots (2 the rail gun's, 3 the rifle's, 4 the pistol's), 5 the smoke bomb. */
export const THROWN = { SPIKES: 2, KUNAI: 3, SHURIKEN: 4, SMOKE: 5 } as const;

// Each starts cocked: the shot leaves at once (gun.ts), so the hand lets it go within the first
// frames, then follows through and comes back to its hold.
const MOTIONS: Record<number, Motion> = {
  // Cocked before the left of the chest, the back of the hand forward; flicked out to the right.
  [THROWN.SHURIKEN]: {
    keys: [
      [0, [-0.08, -0.19, 0.32], [0.6, -1, 0]],
      [0.045, [0.14, -0.15, 0.46], [1, -0.6, 0]],
      [0.11, [0.3, -0.2, 0.38], [1, -0.6, -0.3]],
    ],
    in: 0.02,
    out: [0.11, 0.26],
    release: 0.035,
    fade: 0.03,
  },
  // Up by the ear, the forearm snapped forward and back for each spike of the volley (SPIKE_GAP,
  // 0.05 s apart), then followed through down after the last.
  [THROWN.SPIKES]: {
    keys: [
      [0, [0.2, 0.02, 0.02], [0.8, 0.4, -0.4]],
      [0.025, [0.16, -0.04, 0.4], [0.8, -0.2, -0.4]],
      [0.05, [0.2, 0.0, 0.06], [0.8, 0.4, -0.4]],
      [0.12, [0.1, -0.26, 0.42], [0.8, -0.6, -0.3]],
    ],
    in: 0.02,
    out: [0.16, 0.34],
    release: 0.02,
    fade: 0.015,
  },
  // Behind the head, the elbow up; whipped over the shoulder; down across the body.
  [THROWN.KUNAI]: {
    keys: [
      [0, [0.24, 0.14, -0.14], [0.6, 0.6, -0.4]],
      [0.025, [0.26, 0.12, 0.16], [0.8, 0.2, -0.4]],
      [0.05, [0.12, -0.02, 0.55], [0.8, -0.2, -0.4]],
      [0.18, [-0.02, -0.42, 0.36], [1, -0.8, 0]],
    ],
    in: 0.025,
    out: [0.2, 0.45],
    release: 0.045,
    fade: 0.04,
  },
  // Swung back low by the hip, then forward and up before the chest, near the middle of the view.
  [THROWN.SMOKE]: {
    keys: [
      [0, [0.22, -0.6, -0.08], [0.4, -0.2, -1]],
      [0.05, [0.08, -0.17, 0.42], [0.6, -1, -0.2]],
      [0.16, [0.04, -0.06, 0.5], [0.6, -1, -0.2]],
    ],
    in: 0.025,
    out: [0.22, 0.5],
    release: 0.045,
    fade: 0.04,
  },
};

/** The weapon of `p`'s throws, -1 for none (the yumi, the fists, the katana). */
export const thrownOf = (p: PlayerState, since: number): number =>
  p.down || p.fists || p.wield
    ? -1
    : p.sided
      ? THROWN.SHURIKEN
      : p.railed
        ? THROWN.SPIKES
        : p.rifled
          ? // A smoke bomb's shot set `lob` to NADE_COOL: it counts down from it as `since` goes up.
            p.lob && Math.abs((NADE_COOL - p.lob) / 60 - since) < 0.06
            ? THROWN.SMOKE
            : THROWN.KUNAI
          : -1;

/** A throw at one moment: how much of the right arm it takes, its hand, pole and the hand's axis. */
export interface Throw {
  kind: number;
  w: number;
  hand: Vec3;
  pole: Vec3;
  /** Whether the weapon is still in the hand (its count already spent by the shot). */
  before: boolean;
  /** Whether the weapon has left the hand, until the hand is back in its hold. */
  gone: boolean;
}

const at = (m: Motion, t: number): [Vec3, Vec3, number] => {
  const k = m.keys;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) {
    i++;
  }
  const e = ease(span(t, k[i][0], k[i + 1][0]));
  const w = ease(span(t, 0, m.in)) * (1 - ease(span(t, m.out[0], m.out[1])));
  return [mix(k[i][1], k[i + 1][1], e), mix(k[i][2], k[i + 1][2], e), w];
};

/**
 * `p`'s throw `since` seconds after the shot, the one before `before` seconds before it (Infinity
 * when none): undefined once it is over or when the weapon in hand is not thrown.
 */
export const throwOf = (p: PlayerState, since: number, before: number): Throw | undefined => {
  const kind = thrownOf(p, since);
  const m = MOTIONS[kind];
  if (!m || since >= m.out[1]) {
    return undefined;
  }
  let [hand, pole, w] = at(m, since);
  if (since < m.fade && before + since < m.out[1]) {
    // Faded in from the throw before, where it had got to.
    const [h0, p0, w0] = at(m, before + since);
    const c = ease(since / m.fade);
    [hand, pole, w] = [mix(h0, hand, c), mix(p0, pole, c), w0 + (w - w0) * c];
  }
  return {
    kind,
    w,
    hand,
    pole,
    before: since < m.release,
    gone: since >= m.release && since < m.out[0] + 0.04,
  };
};

/** The left hand while a throwing weapon is in the right: hanging loose before the belly (right, up, forward from the eye). */
const FREE: Vec3 = [-0.08, -0.62, 0.2];

/**
 * Puts the left arm of `q`, `take` of the way, loose before the belly while the right hand has a
 * weapon to throw: from `eye` in the body's level frame `[x, u, f]` (right, up, forward).
 */
export const freeLeft = (q: Pose, eye: Vec3, [x, u, f]: Vec3[], take: number) => {
  if (take < 0.002) {
    return;
  }
  const to = (v: Vec3): Vec3 => [0, 1, 2].map(i => x[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const held = { ...q, rot: q.rot.slice() };
  // The hand's axis across the body, the elbow down and out.
  wield(held, solve(held), J.ARM_L, add(eye, to(FREE)), unit(add(x, f)), to([-0.6, -1, -0.2]));
  for (const j of [J.ARM_L - 1, J.ARM_L, J.ARM_L + 1, J.ARM_L + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], take);
  }
};

/**
 * Puts the right arm of `q` on the throw `th`, `take` of the way, the hand `th.hand` from `eye` in
 * the frame `[x, u, f]` (right, up, forward in the world).
 */
export const throwArm = (q: Pose, th: Throw, eye: Vec3, [x, u, f]: Vec3[], take: number) => {
  const w = th.w * take;
  if (w < 0.002) {
    return;
  }
  const to = (v: Vec3): Vec3 => [0, 1, 2].map(i => x[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const held = { ...q, rot: q.rot.slice() };
  // The hand's axis: up as a gun's grip, leaning the way it throws.
  wield(held, solve(held), J.ARM_R, add(eye, to(th.hand)), unit(add(u, f)), to(th.pole));
  for (const j of [J.ARM_R - 1, J.ARM_R, J.ARM_R + 1, J.ARM_R + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], w);
  }
};
