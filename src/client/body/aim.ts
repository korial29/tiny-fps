import { throwHand } from '../ninja/wind';
import { CHARGE_TAP, CHARGE_TICKS, HEAT_MAX } from '../../shared/constants/guns';
import { TAU } from '../../shared/physics';
import { TAP, swapOf } from '../gun/reload';
import { ease, span } from '../shape/ease';
import { cycleOf } from '../gun/rocket/cycle';
import { pointed } from '../gun/held';
import { GUARD, deflect } from '../katana/poses';
import { OWN } from '../katana/ward/data';
import { flungOwn, spent, thrown, wardHold } from '../katana/ward/pose';
import { poised } from '../katana/progress';
import { add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { THROW, clamp, throwOf } from './constants';
import { FLAK_SWAY, drift, swayed } from './flak-hand';
import {
  CROSSBOW_KIND,
  kin,
  pistolSwaps,
  rifleSwaps,
  reloadMove,
  reloadTurned,
} from './reload-view';
import { PISTOL_SWAY } from './data/pistol';
import { RIFLE_SWAY } from './data/rifle';
import { idle } from './idle';
import { leapGun } from './leap';
import { landGun } from './land';
import type { BodyState } from './state';
import {
  BLADE_DROP,
  BREATH_AT,
  BREATH_ROLL,
  CAUGHT_BACK,
  CAUGHT_DOWN,
  CAUGHT_FOR,
  CHARGE_HZ,
  CHARGE_KICK,
  CHARGE_SHAKE,
  CHARGE_SHAKE_FULL,
  DISC_DIP,
  DISC_EMPTY,
  DRAW_OUT,
  DRAW_ROLL,
  FLAK_HOLD,
  FLAK_KICKS,
  FLAK_NOSE,
  FLAK_RECOIL,
  HOLD_X,
  HOLD_X_MAX,
  HOLD_Y,
  HOLD_Z,
  HOT_SHAKE,
  JOLT_AT,
  JOLT_BACK,
  JOLT_NOSE,
  JOLT_SPAN,
  JOLT_UP,
  KICKS,
  KICK_BACK,
  KICK_NOSE,
  RAISED_NOSE,
  NOSE_SNAP,
  SLIDE_HOLD,
  SLIDE_NOSE,
  LOOK_IN,
  LOOK_NOSE,
  LOOK_ROLL,
  LOOK_UP,
  PULSE_SHARP,
  RIFLE,
  RIFLE_OUT,
  ROCKET_HOLD,
  ROCKET_LOADS,
  ROCKET_NOSE,
  ROCKET_RECOIL,
  SHAKE_X,
  SHAKE_Y,
  SPRINT_SWAY,
  STILLED,
  SWAY_X,
  SWAY_Y,
  TAKE_DROP,
  THROW_DIP,
  TIP_AHEAD_RIFLE,
  TIP_IN,
  TIP_IN_PISTOL,
  TIP_IN_RAIL,
  TIP_IN_RIFLE,
  TIP_NOSE,
  TIP_OUT,
  TIP_PISTOL,
  TIP_RAIL,
  TIP_RIFLE,
  TIP_UP_PISTOL,
  TIP_UP_RAIL,
  TIP_UP_RIFLE,
  ZAP_HZ,
  ZAP_KICK,
  ZAP_SHAKE,
  ZAP_SHAKE_HOT,
} from './data/aim';
import { KICK } from '../ninja/crossbow/swap/data';
import { kickOf } from '../ninja/crossbow/swap/string';
import { DISC_HIP, DISC_RAISE, DISC_TILT } from '../hunter/data/disc';
import { kit } from '../classes/kit';
import { strainOf, tremor } from '../tesla/tremor';

/** The gun's lag through a jump, then its drop through a landing, rewritten each frame (leapGun(), landGun()). */
const JOLT: Vec3 = [0, 0, 0];
/** The Tesla gun's tremor this frame (tremor()), rewritten each frame. */
const FIGHT = [0, 0, 0, 0];

/**
 * The gun in camera space: where its grip is (lower right, rising from below as it is taken, kicked
 * back by a shot, swaying with the run, shaking with a charge) and its axes, pointing at `target`.
 */
export const holster = (st: BodyState): [Vec3, Vec3[]] => {
  const a = st.w.amp * (1 + SPRINT_SWAY * st.w.sprint);
  // A charge or the rail gun's bolt shakes and kicks the gun (ZAP_KICK, CHARGE_KICK).
  const zap = +!!st.me?.zapping;
  const heat = (st.me?.heat ?? 0) / HEAT_MAX;
  const held =
    st.me &&
    !st.me.wield &&
    !(st.ninja && throwHand(st.me) >= 0) &&
    (st.me.charge ?? 0) >= CHARGE_TAP
      ? Math.min(1, (st.me.charge! - CHARGE_TAP) / (CHARGE_TICKS - CHARGE_TAP))
      : -1;
  // The crossbow's kick is its own, by its bolts' clock (swap/string.ts): over before the next.
  const bolt = st.me?.crossbow ? kickOf(st.me) : undefined;
  const kicked =
    (bolt ? 0 : st.kick) +
    ZAP_KICK * zap * Math.max(0, Math.sin(st.clock * TAU * ZAP_HZ)) ** PULSE_SHARP +
    CHARGE_KICK *
      Math.max(held, 0) *
      Math.max(0, Math.sin(st.clock * TAU * CHARGE_HZ)) ** PULSE_SHARP;
  // The Tesla gun fights the hands while its bolt is out, harder as it holds and heats (tremor.ts).
  tremor(st.clock, strainOf(!!zap, st.held, heat), FIGHT);
  const shake =
    (held < 0 ? 0 : CHARGE_SHAKE + CHARGE_SHAKE_FULL * held) +
    zap * (ZAP_SHAKE + ZAP_SHAKE_HOT * heat) +
    (st.me?.hot ? HOT_SHAKE : 0);
  const [s, c] = [Math.sin(TAU * st.gait.phase), Math.cos(TAU * st.gait.phase)];
  // The rail gun is held in both hands like a rifle: nearer the middle and the chest, so that
  // the left hand reaches its front grip.
  // The Hunter's disc (`rifled`) is held in one hand, not shouldered as the rifle.
  // The ninja's crossbow is held as the rifle.
  const rifle = (!!st.me?.rifled && !st.hunter) || !!st.me?.crossbow;
  // The flak shotgun in both hands too, its fore-end where the rifle's handguard is.
  const fl = !!st.me?.flaked;
  const rk = !!st.me?.rocketed && !st.me.crossbow;
  const load = rk ? cycleOf(st.me!) : undefined;
  const r = st.me?.railed || rifle || fl || rk || st.harpoonDraw ? 1 : 0;
  // A swap tips the gun over to show the battery under it, or the capsule on its top, and back.
  // The harpoon stays in aim: its next bolt feeds in on its own (drawHarpoon()).
  const sp = st.me && !st.harpoonDraw ? swapOf(st.me, kin(st)) : -1;
  // Tipped over from the start, and back into aim after the slap (the user, 2026-11-09).
  // The flak shotgun, the pistol and the rifle have their own way through a reload (reloadMove()).
  const own = rifleSwaps(st);
  const keyed = fl || own || pistolSwaps(st);
  const move =
    keyed && sp >= 0
      ? reloadMove(fl ? 4 : st.me!.crossbow ? CROSSBOW_KIND : own ? 3 : 0, sp)
      : undefined;
  const swap = sp < 0 ? 0 : ease(span(sp, 0, TIP_IN)) * (1 - ease(span(sp, TIP_OUT, 1)));
  const tipped = keyed ? 0 : swap;
  const drawTilt = st.harpoonDraw ? 1 - ease(st.harpoonDraw) : 0;
  const disc = st.hunter && !!st.me?.rifled;
  // Standing still the gun breathes (idle()), stilled through a swap, which moves it on its own.
  // Held in both hands it does not roll: the left hand stays on its front grip.
  const rest = idle(st.clock, (1 - clamp(st.w.amp * STILLED)) * (1 - swap));
  // The flak shotgun open floats a little in the hands, as a breath (FLAK_SWAY, the user,
  // 2026-12-02): the channels after the left hand's own (flakGrip()). So do the pistol and the rifle.
  const float = fl ? FLAK_SWAY : own ? RIFLE_SWAY : PISTOL_SWAY;
  const breath = keyed ? swap * swayed(sp) : 0;
  const roll =
    tipped * (rifle ? TIP_RIFLE : r ? TIP_RAIL : TIP_PISTOL) -
    DRAW_ROLL * drawTilt +
    rest.roll * (1 - r) -
    ROCKET_LOADS.roll * (load?.twist ?? 0) +
    (breath && float.roll * breath * drift(sp, BREATH_ROLL));
  const at: Vec3 = [
    Math.min(HOLD_X_MAX, HOLD_X * st.wide) * (1 - RIFLE[0] * r) +
      SWAY_X * a * s +
      st.lift[0] +
      shake * Math.sin(st.clock * SHAKE_X),
    FIGHT[0] +
      HOLD_Y +
      SWAY_Y * a * c -
      TAKE_DROP * (1 - st.w.gun) +
      st.lift[1] +
      shake * Math.sin(st.clock * SHAKE_Y + 1),
    FIGHT[1] +
      // Pushed back at most 15 cm (the flak shotgun FLAK_RECOIL's): past that a kick only throws
      // the nose up.
      HOLD_Z -
      RIFLE[1] * r -
      (fl ? FLAK_RECOIL.back : rk ? ROCKET_RECOIL.back : KICK_BACK) *
        Math.min(kicked, fl ? FLAK_KICKS : KICKS) +
      st.lift[2],
  ];
  at[0] += rest.at[0];
  at[1] += rest.at[1];
  // A jump: the gun lags the push and settles (body/leap.ts).
  const lag = leapGun(st.gait.leap, JOLT);
  at[0] += lag[0];
  at[1] += lag[1];
  at[2] += lag[2];
  // A big drop's landing: the gun out of the view through a roll, a dip on a hard one (body/land.ts).
  const drop = landGun(st.gait.land, JOLT);
  at[0] += drop[0];
  at[1] += drop[1];
  at[2] += drop[2];
  // The rifle sits further out and higher than the rail gun, its counter in the lower view.
  const rf = rifle || fl || st.harpoonDraw ? 1 : 0;
  at[0] += RIFLE_OUT[0] * rf + DRAW_OUT[0] * drawTilt;
  at[1] += RIFLE_OUT[1] * rf + DRAW_OUT[1] * drawTilt;
  at[2] += RIFLE_OUT[2] * rf;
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
    at[1] += ROCKET_RECOIL.lift * Math.min(kicked, KICKS);
  }
  at[0] -= (rf ? TIP_IN_RIFLE : r ? TIP_IN_RAIL : TIP_IN_PISTOL) * tipped;
  at[1] += TIP_UP_RIFLE * rf * tipped;
  at[2] += TIP_AHEAD_RIFLE * rf * tipped;
  at[1] += (r ? TIP_UP_RAIL : TIP_UP_PISTOL) * tipped;
  for (let i = 0; breath && i < 3; i++) {
    at[i] += float.gun[i] * breath * drift(sp, BREATH_AT + i);
  }
  // A one-handed gun comes down to the lower right in a slide, by the lead knee (SLIDE_HOLD).
  for (let i = 0; i < 3; i++) {
    at[i] += SLIDE_HOLD[i] * st.w.slide * (1 - r);
  }
  // The disc is held up into the lower right of the view, so that it shows whole.
  if (disc) {
    at[0] += DISC_RAISE[0];
    at[1] += DISC_RAISE[1];
    at[2] += DISC_RAISE[2];
  }
  // The slap home jolts the gun or the rifle, and it settles (JOLT_UP).
  const jolt =
    sp >= 0 && !st.me?.railed && !keyed
      ? Math.max(0, 1 - Math.abs(sp - TAP - JOLT_AT) / JOLT_SPAN)
      : 0;
  at[1] += JOLT_UP * jolt + (fl ? FLAK_RECOIL.lift * Math.min(kicked, FLAK_KICKS) : 0);
  at[2] += JOLT_BACK * jolt;
  // A shot kicks the nose up; a swap lifts it too, the rail gun's down.
  const l = Math.hypot(...st.target);
  const to: Vec3 = [
    st.target[0] + FIGHT[2] * l,
    st.target[1] +
      FIGHT[3] * l +
      ((fl ? FLAK_RECOIL.nose : rk ? ROCKET_RECOIL.nose : KICK_NOSE) * kicked +
        (r ? 0 : TIP_NOSE) * tipped +
        JOLT_NOSE * jolt -
        (r
          ? 0
          : RAISED_NOSE * st.overChest +
            SLIDE_NOSE * clamp((st.w.slide - NOSE_SNAP[0]) / NOSE_SNAP[1])) +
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
    const reach = kit.hunter.discReach(st.discHeld);
    at[0] += DISC_HIP[0] * reach;
    at[1] += DISC_HIP[1] * reach;
    at[2] += DISC_HIP[2] * reach;
    const hold = pointed(at, add(at, [0, 1 - DISC_DIP * reach, DISC_TILT]), [0, 0, -1], [-1, 0, 0]);
    // Empty, the hand sinks a little; the disc caught back knocks it back and down.
    const empty = st.discIn() ? 0 : 1;
    const caught = Math.max(0, 1 - st.discBack / CAUGHT_FOR) ** 2;
    at[1] -= DISC_EMPTY * empty + CAUGHT_DOWN * caught;
    at[2] -= CAUGHT_BACK * caught;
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
      [s, THROW_DIP, c],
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
  at[0] -= LOOK_IN * look;
  at[1] += LOOK_UP * look;
  to[0] -= LOOK_NOSE * look * l;
  if (fl) {
    to[0] += FLAK_NOSE[0] * l;
    to[1] += FLAK_NOSE[1] * l;
  }
  if (bolt) {
    const [k, side] = bolt;
    at[1] += KICK.up * k;
    at[2] -= KICK.back * k;
    to[0] += KICK.side * side * l;
    to[1] += KICK.nose * k * l;
  }
  if (rk) {
    to[0] += ROCKET_NOSE[0] * l;
    to[1] += ROCKET_NOSE[1] * l;
  }
  const turned = roll - LOOK_ROLL * look + (bolt ? KICK.lean * bolt[2] : 0);
  const [rc, rs] = [Math.cos(turned), Math.sin(turned)];
  // The rocket launcher lies along the look, its axis not dipped as a pistol's.
  const ax = pointed(at, to, [rc, rs, 0], [-rs, rc, 0], rk || fl ? 0 : undefined);
  return move ? [add(at, [move[0], move[1], move[2]]), reloadTurned(ax, move)] : [at, ax];
};

/**
   * The katana in camera space, in the guard (rising from below as it is drawn, swaying with the
   * run) or in the cut: where the right hand holds its grip and the way the blade points.

   */
export const blade = (st: BodyState) => {
  const a = st.w.amp * (1 + SPRINT_SWAY * st.w.sprint);
  const [s, c] = [Math.sin(TAU * st.gait.phase), Math.cos(TAU * st.gait.phase)];
  // His guard held up (katana/ward/); his own cut parried goes out of the blade as it is flung aside.
  const wide = !st.hunter && st.prog < 0 && thrown(st.ward) ? st.ward : undefined;
  const left = wide ? spent(wide) : 0;
  const swung =
    wide && left > 0
      ? poised({ cut: wide.cut }, wide.prog, st.clock, st.flow).map(
          (v, i) => GUARD[i] + (v - GUARD[i]) * left,
        )
      : poised(st.me ?? {}, Math.max(st.prog, 0), st.clock, st.flow);
  const k = wardHold(deflect(swung, st.braced), st.hunter ? undefined : st.ward, OWN, st.prog);
  if (wide) {
    flungOwn(k, wide);
  }
  // The guard breathes standing still, but not through a cut.
  const rest = idle(st.clock, (1 - clamp(st.w.amp * STILLED)) * +(st.prog < 0));
  const at: Vec3 = [
    k[0] + SWAY_X * a * s + rest.at[0],
    k[1] + SWAY_Y * a * c - BLADE_DROP * (1 - st.w.blade) + rest.at[1],
    k[2],
  ];
  return { at, g: unit([k[3], k[4], k[5]]) };
};
