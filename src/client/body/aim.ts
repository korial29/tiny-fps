import { throwHand } from '../ninja/wind';
import { CHARGE_TAP, CHARGE_TICKS, HEAT_MAX } from '../../shared/constants/guns';
import { TAU } from '../../shared/physics';
import { FLAK_STEPS } from '../gun/flak';
import { ease, TAP, span, swapOf } from '../gun/reload';
import { cycleOf } from '../gun/rocket/cycle';
import { pointed } from '../gun/held';
import { deflect } from '../katana/poses';
import { poised } from '../katana/progress';
import { add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { DISC_HIP, DISC_RAISE, DISC_TILT, discReach } from '../hunter/disc';
import { THROW, clamp, throwOf } from './constants';
import { FLAK_SWAY, drift, swayed } from './flak-hand';
import { idle } from './idle';
import type { BodyState } from './state';

const RIFLE = [0.45, 0.14];
/**
 * The flak shotgun in first person (the user, 2026-12-01): its grip this far right, up and out
 * (metres) of the rifle's, so that it reads whole in the lower right, both hands on it.
 */
const FLAK_HOLD = [0.09, -0.03, -0.17];
/**
 * Broken open, it comes left toward the middle and further out, rolled a little to its left
 * (radians), its nose turned right (`yaw`) and down (`pitch`, tangents): its open breech seen from
 * over it, the shells going in under the eye, the left hand under them.
 */
const FLAK_OPENED = { at: [0.14, -0.07, 0.2], roll: -0.4, yaw: 0.5, pitch: 0 };
/**
 * Shut with a flick (the user, 2026-12-01, after a clip they showed): the gun swung up, its nose
 * high, round FLAK_STEPS.shut: the share of the reload it peaks at, half the share it lasts, metres
 * it rises and the tangent its nose goes up.
 */
const FLAK_FLICK = { at: 0.9, half: 0.07, lift: 0.06, nose: 0.8 };

/**
 * A shot's kick of the flak shotgun held close (the user, 2026-12-01: after a clip they showed):
 * metres it goes back and up and the tangent its nose goes up, a kick's unit each (a double
 * kicks 5.75; it counts up to 5).
 * Held 11 cm from the eye, the rifle's 5 cm a unit took its grip behind the eye.
 */
const FLAK_RECOIL = { back: 0.018, nose: 0.1, lift: 0.006 };
/**
 * The rocket launcher in first person (the user, 2026-12-04: Unreal Tournament's framing): its grip
 * this far right, up and out (metres) of the rail gun's, so that the gun is large in the lower right,
 * pointing up to the crosshair, the player looking down on its plate and its screen.
 */
const ROCKET_HOLD = [0.082, -0.075, -0.055];
/** Its nose turned this much left and up of the crosshair (tangents): more of the drum shows beside the collar. */
const ROCKET_NOSE = [-0.07, 0.045];
/** A volley's kick, as FLAK_RECOIL; a rocket rammed home pushes the gun ahead and down (metres), and the drum's turn rolls it (radians). */
const ROCKET_RECOIL = { back: 0.02, nose: 0.045, lift: 0.006 };
const ROCKET_LOADS = { ahead: 0.007, down: 0.003, roll: 0.022 };

/**
 * The gun in camera space: where its grip is (lower right, rising from below as it is taken, kicked
 * back by a shot, swaying with the run, shaking with a charge) and its axes, pointing at `target`.
 */
export const holster = (st: BodyState): [Vec3, Vec3[]] => {
  const a = st.w.amp * (1 + 0.5 * st.w.sprint);
  // A charge past a tap shakes the gun like the rail gun's bolt (the user, 2026-11-09): 1.5 mm
  // at once, 6 mm at the full charge, and kicks it 8 times a second, harder as it grows.
  // The rail gun's bolt kicks it at each pulse of the arc, 7 a second, and shakes it, harder as
  // it heats; overheated it trembles (the user, 2026-11-08).
  const zap = +!!st.me?.zapping;
  const heat = (st.me?.heat ?? 0) / HEAT_MAX;
  const held =
    st.me &&
    !st.me.wield &&
    !(st.ninja && throwHand(st.me) >= 0) &&
    (st.me.charge ?? 0) >= CHARGE_TAP
      ? Math.min(1, (st.me.charge! - CHARGE_TAP) / (CHARGE_TICKS - CHARGE_TAP))
      : -1;
  const kicked =
    st.kick +
    0.6 * zap * Math.max(0, Math.sin(st.clock * TAU * 7)) ** 6 +
    0.35 * Math.max(held, 0) * Math.max(0, Math.sin(st.clock * TAU * 8)) ** 6;
  const shake =
    (held < 0 ? 0 : 0.0015 + 0.0045 * held) +
    zap * (0.0012 + 0.004 * heat) +
    (st.me?.hot ? 0.002 : 0);
  const [s, c] = [Math.sin(TAU * st.gait.phase), Math.cos(TAU * st.gait.phase)];
  // The rail gun is held in both hands like a rifle: nearer the middle and the chest, so that
  // the left hand reaches its front grip.
  // The Hunter's disc (`rifled`) is held in one hand, not shouldered as the rifle.
  const rifle = !!st.me?.rifled && !st.hunter;
  // The flak shotgun in both hands too, its fore-end where the rifle's handguard is.
  const fl = !!st.me?.flaked;
  const rk = !!st.me?.rocketed;
  const load = rk ? cycleOf(st.me!) : undefined;
  const r = st.me?.railed || rifle || fl || rk || st.harpoonDraw ? 1 : 0;
  // A swap tips the gun over to show the battery under it, or the capsule on its top, and back.
  // The harpoon stays in aim: its next bolt feeds in on its own (drawHarpoon()).
  const sp = st.me && !st.harpoonDraw ? swapOf(st.me) : -1;
  // Tipped over from the start, and back into aim after the slap (the user, 2026-11-09).
  // The flak shotgun is brought toward the middle, its breech under the eye, while it is open.
  const tipped =
    sp < 0
      ? 0
      : ease(span(sp, 0, 0.12)) *
        (1 - ease(fl ? span(sp, FLAK_STEPS.shut - 0.04, 1) : span(sp, 0.8, 1)));
  const drawTilt = st.harpoonDraw ? 1 - ease(st.harpoonDraw) : 0;
  const disc = st.hunter && !!st.me?.rifled;
  // Standing still the gun breathes (idle()), stilled through a swap, which moves it on its own.
  // Held in both hands it does not roll: the left hand stays on its front grip.
  const rest = idle(st.clock, (1 - clamp(st.w.amp * 4)) * (1 - tipped));
  // The flak shotgun open floats a little in the hands, as a breath (FLAK_SWAY, the user,
  // 2026-12-02): the channels after the left hand's own (flakGrip()).
  const breath = fl ? tipped * swayed(sp) : 0;
  const roll =
    tipped * (fl ? FLAK_OPENED.roll : rifle ? -1.1 : r ? 0.35 : -1.25) -
    0.78 * drawTilt +
    rest.roll * (1 - r) -
    ROCKET_LOADS.roll * (load?.twist ?? 0) +
    (breath && FLAK_SWAY.roll * breath * drift(sp, 9));
  const at: Vec3 = [
    Math.min(0.22, 0.18 * st.wide) * (1 - RIFLE[0] * r) +
      0.012 * a * s +
      st.lift[0] +
      shake * Math.sin(st.clock * 53),
    -0.25 + 0.018 * a * c - 0.3 * (1 - st.w.gun) + st.lift[1] + shake * Math.sin(st.clock * 61 + 1),
    // Pushed back at most 15 cm (the flak shotgun FLAK_RECOIL's): past that a kick only throws
    // the nose up.
    0.4 -
      RIFLE[1] * r -
      (fl ? FLAK_RECOIL.back : rk ? ROCKET_RECOIL.back : 0.05) * Math.min(kicked, fl ? 5 : 3) +
      st.lift[2],
  ];
  at[0] += rest.at[0];
  at[1] += rest.at[1];
  // The rifle sits further out and higher than the rail gun, its counter in the lower view.
  const rf = rifle || fl || st.harpoonDraw ? 1 : 0;
  at[0] += 0.02 * rf + 0.085 * drawTilt;
  at[1] += 0.045 * rf - 0.045 * drawTilt;
  at[2] += 0.02 * rf;
  // The flak shotgun is short: nearer the eye and further right, so that it fills the lower right.
  if (fl) {
    at[0] += FLAK_HOLD[0];
    at[1] += FLAK_HOLD[1];
    at[2] += FLAK_HOLD[2];
  }
  if (load) {
    at[0] += ROCKET_HOLD[0];
    at[1] += ROCKET_HOLD[1] - ROCKET_LOADS.down * load.jolt;
    at[2] += ROCKET_HOLD[2] + ROCKET_LOADS.ahead * load.jolt;
    at[1] += ROCKET_RECOIL.lift * Math.min(kicked, 3);
  }
  at[0] -= (fl ? FLAK_OPENED.at[0] : rf ? 0.1 : r ? 0.04 : 0.12) * tipped;
  at[1] += (fl ? FLAK_OPENED.at[1] : 0.03 * rf) * tipped;
  at[2] += (fl ? FLAK_OPENED.at[2] : 0.1 * rf) * tipped;
  at[1] += (r ? 0.03 : 0.17) * tipped;
  for (let i = 0; breath && i < 3; i++) {
    at[i] += FLAK_SWAY.gun[i] * breath * drift(sp, 6 + i);
  }
  // The disc is held up into the lower right of the view, so that it shows whole.
  if (disc) {
    at[0] += DISC_RAISE[0];
    at[1] += DISC_RAISE[1];
    at[2] += DISC_RAISE[2];
  }
  // The slap home jolts the gun or the rifle: up 1.5 cm and back 1 cm, the nose kicked up, and
  // it settles (the user, 2026-11-09: a slight shock).
  // The flak shotgun's jolt is its barrels snapped shut.
  const jolt =
    sp >= 0 && !st.me?.railed
      ? Math.max(0, 1 - Math.abs(sp - (fl ? FLAK_STEPS.shut : TAP) - 0.02) / 0.04)
      : 0;
  const fu = fl && sp >= 0 ? clamp(1 - Math.abs(sp - FLAK_FLICK.at) / FLAK_FLICK.half) : 0;
  const flick = fu * fu * (3 - 2 * fu);
  at[1] +=
    0.015 * jolt + (fl ? FLAK_RECOIL.lift * Math.min(kicked, 5) : 0) + FLAK_FLICK.lift * flick;
  at[2] += 0.01 * jolt;
  // A shot kicks the nose up; a swap lifts it too, the rail gun's down.
  const l = Math.hypot(...st.target);
  const to: Vec3 = [
    st.target[0],
    st.target[1] +
      ((fl ? FLAK_RECOIL.nose : rk ? ROCKET_RECOIL.nose : 0.1) * kicked +
        (r ? 0 : 0.2) * tipped +
        0.06 * jolt +
        FLAK_FLICK.nose * flick +
        rest.nose) *
        l,
    st.target[2],
  ];
  if (disc) {
    // The disc as in the user's picture (2026-11-23): the back of the hand to the eye, the
    // fingers up and leaning ahead by DISC_TILT, the palm flat on the hub of the disc standing
    // behind it, the fingers over its face between the blades.
    // Taken at his hip first (DISC_DRAW): the hand goes down to the belt, the fingers tipped
    // ahead, and comes up with the disc.
    const reach = discReach(st.discHeld);
    at[0] += DISC_HIP[0] * reach;
    at[1] += DISC_HIP[1] * reach;
    at[2] += DISC_HIP[2] * reach;
    const hold = pointed(at, add(at, [0, 1 - 1.4 * reach, DISC_TILT]), [0, 0, -1], [-1, 0, 0]);
    // Empty, the hand sinks a little; the disc caught back knocks it back and down.
    const empty = st.discIn() ? 0 : 1;
    const caught = Math.max(0, 1 - st.discBack / 0.25) ** 2;
    at[1] -= 0.035 * empty + 0.03 * caught;
    at[2] -= 0.05 * caught;
    const [k, phi] = throwOf(st.discThrow);
    if (k <= 0) {
      return [at, hold];
    }
    // The throw (the user, 2026-11-24): a flat backhand, the disc lying under the palm. The hand
    // swings on an arc round the chest from across it on the left out to the right, the fingers
    // along the arc's radius, and comes back to the hold.
    const [s, c] = [Math.sin(phi), Math.cos(phi)];
    const [side, up, fingers]: Vec3[] = [
      [0, 1, 0],
      [-c, 0, s],
      [s, -0.15, c],
    ];
    const to: Vec3 = [
      THROW.centre[0] + THROW.radius * s,
      THROW.centre[1],
      THROW.centre[2] + THROW.radius * c,
    ];
    const p = mix(at, to, k);
    return [
      p,
      pointed(p, add(p, mix(hold[2], fingers, k)), mix(hold[0], side, k), mix(hold[1], up, k)),
    ];
  }
  // A look at the side of a gun in one hand (idle()): it comes up toward the middle, its nose
  // turned left and its top rolled right, so that its left side faces the eye.
  const look = rest.look * (1 - r);
  at[0] -= 0.03 * look;
  at[1] += 0.025 * look;
  to[0] -= 0.3 * look * l;
  // The flak shotgun broken open turns its muzzles to the right (FLAK_OPENED.yaw, the tangent of
  // the turn), its breech to the eye's left: the left hand pushes the shells in from that side,
  // and the open breech and the dropped barrels show beside it.
  if (fl) {
    to[0] += FLAK_OPENED.yaw * tipped * l;
    to[1] += FLAK_OPENED.pitch * tipped * l;
  }
  if (rk) {
    to[0] += ROCKET_NOSE[0] * l;
    to[1] += ROCKET_NOSE[1] * l;
  }
  const turned = roll - 0.35 * look;
  const [rc, rs] = [Math.cos(turned), Math.sin(turned)];
  // The rocket launcher lies along the look, its axis not dipped as a pistol's.
  return [at, pointed(at, to, [rc, rs, 0], [-rs, rc, 0], rk ? 0 : undefined)];
};

/**
   * The katana in camera space, in the guard (rising from below as it is drawn, swaying with the
   * run) or in the cut: where the right hand holds its grip and the way the blade points.

   */
export const blade = (st: BodyState) => {
  const a = st.w.amp * (1 + 0.5 * st.w.sprint);
  const [s, c] = [Math.sin(TAU * st.gait.phase), Math.cos(TAU * st.gait.phase)];
  const k = deflect(poised(st.me ?? {}, Math.max(st.prog, 0), st.clock), st.braced);
  // The guard breathes standing still, but not through a cut.
  const rest = idle(st.clock, (1 - clamp(st.w.amp * 4)) * +(st.prog < 0));
  const at: Vec3 = [
    k[0] + 0.012 * a * s + rest.at[0],
    k[1] + 0.018 * a * c - 0.35 * (1 - st.w.blade) + rest.at[1],
    k[2],
  ];
  return { at, g: unit([k[3], k[4], k[5]]) };
};
