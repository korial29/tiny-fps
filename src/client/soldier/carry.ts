import { RUN_SPEED } from '../../shared/constants/core';
import { FLAK_HOLD } from './data/carry';
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import { ROLE } from '../../shared/kit';
import type { PlayerState } from '../../shared/types';
import { KATANA_LEFT, KATANA_TILT, S0, reach, shrug } from '../body/reach';
import { clasp, wield } from '../body/wield';
import { inv } from '../body/constants';
import { FLAK_STEPS } from '../gun/flak';
import { LONG_HOLD, kindOf } from '../gun/kinds';
import { RIFLE_HOLD } from '../gun/rifle';
import { foregrip, span, swapOf } from '../gun/reload';
import { shouldered } from '../gun/held';
import { BEHIND } from '../katana/constants';
import { BOW, DEFLECT_LOW, deflect, parrying } from '../katana/poses';
import { LEADS, shifted } from '../katana/flow';
import type { Flow } from '../katana/flow';
import { SWAY, bent, engaged, poised } from '../katana/progress';
import { footwork, stepping } from '../katana/step';
import { HEADED as WARD_HEADED, SEEN } from '../katana/ward/data';
import {
  CHEST,
  HEAD,
  NECK,
  WAIST,
  flungOpen,
  spent,
  thrown,
  wardHips,
  wardHold,
  wardTrunk,
  warded,
} from '../katana/ward/pose';
import { PART_HANDS, PART_HIPS } from '../katana/ward/state';
import type { Ward } from '../katana/ward/state';
import { add, basis, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { ease } from '../gait/maths';
import { balanceOf } from '../gait/stagger';
import { JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { lifted } from './animate';
import { checking } from './check';
import { GUN_READY } from '../ready/data';
import type { HELD } from '../ready/blade';
import { elbowed, muzzle, tightness } from '../ready/gun';
import { far } from './common';
import type { Runner } from './types';
import { HEAT_MAX } from '../../shared/constants/guns';
import { PULSE_SHARP, ZAP_HZ } from '../body/data/aim';
import { BRACE } from '../tesla/constants';
import { strainOf, tremor } from '../tesla/tremor';

/** The Tesla gun's tremor in his hands this frame (tremor()), rewritten each frame. */
const FIGHT = [0, 0, 0, 0];
import {
  POCKET,
  RIFLE_POCKET,
  RIFLE_ELBOW,
  HIP,
  HIP_SWAY,
  HIP_KICK,
  HIP_OPEN,
  FLAK_PAD,
  TIPPED,
  BLADED,
  LEAN,
  BENT,
  HIP_REACH,
  ROCKET_HEAD,
  ROCKET_LIFE,
  ROCKET_SHOULDER,
  ROCKET_TILT,
  FORE_TILT,
  FORE_POLE,
  FORE_DOWN,
  LOW,
  RESTED,
  CARRY,
  OFF_HAND,
  HUNT,
  HUNCH,
  GUARD_DRIFT,
  LEFT,
  CRADLE,
  CRADLE_KEYS,
  PUMP_TWIST,
  STEP,
} from './data/carry';
import { keyed } from '../body/keyed';
import { kit } from '../classes/kit';
import { alive, kicked, rested, sighted, wander } from './shoulder';
export { POCKET, HIP_OPEN } from './data/carry';

export { ease };
/**
 * How far a runner has his long gun down to the low ready, 0 to 1: in a sprint, or a moment
 * standing still, when he is not firing; and staggering from a bump (gait/stagger.ts), when he cannot.
 */
export const lowered = (r: Runner): number =>
  Math.max(
    ease((Math.hypot(r.p.vx, r.p.vz) - RUN_SPEED - 0.5) / 1.5) * (1 - r.aim),
    RESTED * checking(r),
    // Standing ready, a tight low ready of its own (GUN_READY) until he aims or fires.
    kindOf(r.p) < 4 ? tightness(r) * (1 - r.aim) : 0,
    // Not a gun at the hip (the flak shotgun, the rocket launcher): it is low already.
    kindOf(r.p) < 4 ? Math.min(1, balanceOf(r.gait.stagger)) : 0,
  );

/**
 * The pose `from` (solved: `s0`) with the runner's long gun in both hands: the butt in the right
 * shoulder, the barrel along the look (at the shot while it fires) or down and across at the low
 * ready of a sprint, the left hand on its front grip. The trunk turns about the vertical behind
 * the gun until the left arm reaches its grip bent (BENT), and leans with the barrel's pitch; the
 * head stays on the look.
 */
export const carried = (from: Pose, s0: ReturnType<typeof solve>, r: Runner): Pose => {
  const { p } = r;
  const kind = kindOf(p);
  const low = lowered(r);
  const [side, top, look] = basis(p.yaw, p.pitch);
  const [x, u, f] = basis(p.yaw, 0);
  // The rocket launcher's sprint carry tips its nose less, over the shoulder (ROCKET_SHOULDER.low).
  const [round, up] = muzzle(r, kind == 5 ? ROCKET_SHOULDER.low : LOW);
  const d = basis(p.yaw + round, up)[2];
  const way = unit([0, 1, 2].map(i => look[i] + (d[i] - look[i]) * low) as Vec3);
  const riding = p.mode == MODE.RIDE;
  // The Tesla gun's bolt out (the user, 2026-12-12): he braces into it, the gun fights his arms,
  // wandering and buzzing (tremor.ts), and kicks at each pulse of the arc.
  const zap = kind == 2 && !!p.zapping && !low;
  const strain = strainOf(zap, r.zapHeld ?? 0, (p.heat ?? 0) / HEAT_MAX);
  tremor(r.t, strain, FIGHT);
  const pulse = zap ? Math.max(0, Math.sin(r.t * TAU * ZAP_HZ)) ** PULSE_SHARP : 0;
  // The rocket launcher on the shoulder: the trunk leans into it (ROCKET_SHOULDER.lean).
  const bow =
    (riding ? 0 : LEAN * Math.asin(way[1])) +
    (zap ? BRACE.lean : 0) -
    (kind == 5 && !riding ? 2 * ROCKET_SHOULDER.lean : 0);
  const lean = axis(x, bow / 2);
  const ahead = far(p);
  // The left elbow under the gun: under a handguard further back and less out (FORE_POLE).
  // Under the rocket launcher it goes out a little, off the chest (ROCKET_SHOULDER.fore).
  const [px, pu, pf] =
    kind == 3 || kind == 4 ? FORE_POLE : kind == 5 ? ROCKET_SHOULDER.fore : [0.4, 1, 0.2];
  // Standing ready it is in under the gun and back (GUN_READY.pole), the muzzle down.
  const tight = kind < 4 ? tightness(r) : 0;
  const [qx, , qf] = GUN_READY.pole;
  const [out, aft] = [px + (qx - px) * tight, pf + (qf - pf) * tight];
  const pole = [0, 1, 2].map(i => -out * x[i] - pu * u[i] - aft * f[i]) as Vec3;
  // The rifle reloaded is cradled up before the shoulder (CRADLE), its beats in the trunk too.
  const swap =
    kind == 3 && r.look?.role !== ROLE.HUNTER && r.look?.role !== ROLE.NINJA ? swapOf(p) : -1;
  const beats = swap < 0 ? undefined : keyed(CRADLE_KEYS, swap);
  const pocket = kind == 3 ? RIFLE_POCKET : POCKET;
  const elb = ROCKET_SHOULDER.elbow;
  // Under the rocket launcher the body lives on (alive()).
  const life = kind == 5 ? alive(r) : undefined;
  /** The trunk turned by `turned`, the gun shouldered in the right hand; the left hand's place on it, and how far its wrist is from its shoulder. */
  const hold = (turned: number, beat?: number[]) => {
    const pose = { ...from, rot: from.rot.slice() };
    for (const [j, k] of [
      [J.SPINE, 0.4],
      [J.CHEST, 0.6],
    ]) {
      const up = solve(pose).rot[PARENT[j]];
      pose.rot[j] = mul(
        inv(up),
        mul(mul(lean, axis([0, 1, 0], -k * turned)), mul(up, pose.rot[j])),
      );
    }
    // Under the rocket launcher the right shoulder and the chest live on (alive()).
    if (life) {
      // Both arms start from hanging still, not from the gait's swing: the reach solves keep the
      // twist they start with, and the swing's twisted the upper arms on each stride.
      for (const j of [J.CLAVICLE_R, J.ARM_R, J.CLAVICLE_L, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
        pose.rot[j] = [0, 0, 0, 1];
      }
      pose.rot[J.CLAVICLE_R] = mul(pose.rot[J.CLAVICLE_R], axis([0, 0, 1], life.shrug));
      // The left shoulder blade forward round the chest, as a hand reaching for the front grip.
      pose.rot[J.CLAVICLE_L] = mul(
        pose.rot[J.CLAVICLE_L],
        mul(axis([0, 1, 0], ROCKET_SHOULDER.blade + life.blade[0]), axis([0, 0, 1], life.blade[1])),
      );
      pose.rot[J.CHEST] = mul(pose.rot[J.CHEST], axis([0, 1, 0], life.twist));
      pose.rot[J.SPINE] = mul(
        pose.rot[J.SPINE],
        mul(axis([1, 0, 0], life.bend[0]), axis([0, 0, 1], life.bend[1])),
      );
    }
    let s = solve(pose);
    pose.rot[J.NECK] = mul(inv(s.rot[J.CHEST]), s0.rot[J.NECK]);
    if (life) {
      // The head goes with the trunk's drift a share (ROCKET_HEAD.carried), not held still in the
      // world against it: the neck had only the trunk's sway to undo, a single wave.
      const c = ROCKET_HEAD.carried;
      // On the move the head rides the chest's sway a changing share, never held the same.
      pose.rot[J.NECK] = slerp(pose.rot[J.NECK], from.rot[J.NECK], life.ride);
      pose.rot[J.NECK] = mul(
        mul(
          mul(axis([0, 1, 0], c * life.twist), axis([1, 0, 0], c * life.bend[0])),
          axis([0, 0, 1], c * life.bend[1]),
        ),
        pose.rot[J.NECK],
      );
    }
    const spine = turn(s.rot[J.CHEST], [0, 1, 0]);
    const tipped = Math.abs(way[0] * spine[0] + way[1] * spine[1] + way[2] * spine[2]);
    // The flak shotgun at the hip (the user, 2026-12-01: a sawed-off's hold): its stock's pad
    // tucked by the right hip under the forearm, its barrels level ahead, on the shot as it fires.
    // It swings with the stride (the user, 2026-12-01: the walk was stiff): ahead and back with
    // the right leg, up at each footfall's push, and its barrels sway across, more at speed.
    // The rocket launcher rests on the right shoulder instead (shoulder.ts).
    const hip = kind == 4;
    const hipAt = HIP;
    const stride = hip ? Math.min(Math.hypot(p.vx, p.vz) / RUN_SPEED, 1.4) * (1 - r.aim) : 0;
    const [sw, bob] = [Math.sin(TAU * r.gait.phase), Math.cos(2 * TAU * r.gait.phase)];
    // A shot throws it back and its muzzle up, and it comes back in a quarter of a second.
    const kick = hip ? Math.max(0, 1 - r.since / HIP_KICK[0]) ** 2 : 0;
    const sp = hip ? swapOf(p) : -1;
    const open =
      sp >= 0
        ? ease(span(sp, FLAK_STEPS.drop, FLAK_STEPS.open + 0.03)) *
          (1 - ease(span(sp, FLAK_STEPS.flick, FLAK_STEPS.back)))
        : 0;
    const flick = sp >= 0 ? Math.max(0, 1 - Math.abs(sp - FLAK_STEPS.flick) / 0.07) : 0;
    const swing = [
      hipAt[0] + HIP_SWAY[0] * sw * stride + HIP_OPEN.at[0] * open,
      hipAt[1] + HIP_SWAY[1] * bob * stride + HIP_KICK[2] * kick + HIP_OPEN.at[1] * open,
      hipAt[2] + HIP_SWAY[2] * sw * stride - HIP_KICK[1] * kick + HIP_OPEN.at[2] * open,
    ];
    const butt = hip
      ? add(
          s.pos[J.PELVIS],
          [0, 1, 2].map(i => x[i] * swing[0] + u[i] * swing[1] + f[i] * swing[2]) as Vec3,
        )
      : kind == 5
        ? rested(s, r, x, u, f)
        : add(
            s.pos[J.ARM_R],
            turn(s.rot[J.CHEST], [
              pocket[0] + FIGHT[0],
              pocket[1] + FIGHT[1],
              pocket[2] - TIPPED * tipped,
            ]),
          );
    // The flak shotgun's barrels stay level.
    const level = hip
      ? ([0, 1, 2].map(
          i =>
            butt[i] + 30 * f[i] + HIP_SWAY[3] * 30 * sw * stride * x[i] - 30 * 0.06 * stride * u[i],
        ) as Vec3)
      : ahead;
    const to = [0, 1, 2].map(
      i => (level[i] + (r.focus[i] - level[i]) * r.aim) * (1 - low) + (butt[i] + 30 * d[i]) * low,
    ) as Vec3;
    if (zap) {
      // The nose wanders off the aim and back; the aim itself does not move.
      const far = Math.hypot(...sub(to, butt));
      // Each pulse of the arc kicks its nose up: the shoulder takes it, the left hand rides it.
      const up = FIGHT[3] + BRACE.kick * pulse * strain;
      [0, 1, 2].forEach(i => (to[i] += far * (side[i] * FIGHT[2] + top[i] * up)));
    }
    let [right, above] = [side, top];
    if (kind == 5) {
      // A volley rocks the launcher back on the shoulder, its nose up; held up, the aim wanders.
      const [back, rise, aside] = kicked(r);
      const [wx, wy, roll] = wander(r);
      const far = Math.hypot(...sub(to, butt));
      // Walking, the nose swings with the gait.s chest (before the hold turns it) a share
      // (ROCKET_LIFE.follow); aiming, it stays on the aim.
      // Its yaw off the hold's own turn: the gait's swing and the body's drift (alive()).
      // (From its right, which stays level as he looks down, where its front tips over.)
      const chest = turn(s.rot[J.CHEST], [1, 0, 0]);
      const yawed = Math.atan2(-dot(chest, f), dot(chest, x)) - turned;
      // Aiming on the run it follows a share (ROCKET_LIFE.steady): his stride shakes the aim.
      const moving = Math.min(Math.hypot(p.vx, p.vz) / RUN_SPEED, 1);
      const swung =
        ROCKET_LIFE.follow * (1 - r.aim * (1 - ROCKET_LIFE.steady * moving)) * Math.sin(yawed);
      [0, 1, 2].forEach(i => {
        butt[i] -= back * f[i];
        to[i] += far * (x[i] * (aside + wx + swung) + u[i] * (rise + wy));
      });
      // Canted on the shoulder, its top a little toward the head (ROCKET_SHOULDER.cant).
      const cant = ROCKET_SHOULDER.cant + roll;
      const [c, n] = [Math.cos(cant), Math.sin(cant)];
      [right, above] = [
        [0, 1, 2].map(i => side[i] * c + top[i] * n) as Vec3,
        [0, 1, 2].map(i => top[i] * c - side[i] * n) as Vec3,
      ];
    }
    // The rifle's elbow, as a way from the arm's line: beside the stock in the aim, under it in the cradle.
    let tuck = tight ? mix(RIFLE_ELBOW, elbowed(r), tight) : RIFLE_ELBOW;
    if (beat) {
      const { at: off, nose, roll, sky, low } = CRADLE;
      // The way past the shoulder is another looking up, and with the chest leant over (crouched).
      const [a, b] = [Math.max(look[1], 0), Math.max(dot(spine, f), 0)].map(v => v * beat[3]);
      const [up, nod, , rise, lean, out, down] = beat.map((v, i) => v + a * sky[i] + b * low[i]);
      const was = unit(sub(to, butt));
      [0, 1, 2].forEach(i => {
        const hold = s.pos[J.ARM_R][i] + x[i] * off[0] + u[i] * off[1] + f[i] * off[2];
        butt[i] += lean * (hold - butt[i]) + rise * u[i] + out * f[i];
      });
      const at = unit([0, 1, 2].map(i => x[i] * nose[0] + u[i] * nose[1] + f[i] * nose[2]) as Vec3);
      const line = unit([0, 1, 2].map(i => was[i] + (at[i] - was[i]) * up + nod * u[i]) as Vec3);
      [0, 1, 2].forEach(i => (to[i] = butt[i] + 30 * line[i]));
      // Its top over to the right, the well to the left hand.
      const flat = unit(mix(side, x, Math.min(Math.max(up, 0), 1)));
      const s1 = unit(sub(flat, line.map(v => v * dot(flat, line)) as Vec3));
      const u1 = cross(s1, line);
      const tilt = roll * lean;
      const [c, n] = [Math.cos(tilt), Math.sin(tilt)];
      right = [0, 1, 2].map(i => s1[i] * c - u1[i] * n) as Vec3;
      above = [0, 1, 2].map(i => u1[i] * c + s1[i] * n) as Vec3;
      tuck = mix(tuck, CRADLE.elbow, Math.min(Math.max(down, 0), 1));
    }
    if (kick > 0 || open > 0 || flick > 0) {
      const far = Math.hypot(...sub(to, butt));
      const lift = HIP_KICK[3] * kick - HIP_OPEN.down * open + HIP_OPEN.flick * flick;
      [0, 1, 2].forEach(i => (to[i] += far * (u[i] * lift + x[i] * HIP_OPEN.right * open)));
    }
    const [at, ax] = hip
      ? shouldered(butt, to, x, u, kind, FLAK_PAD)
      : shouldered(butt, to, right, above, kind, kind == 5 ? ROCKET_SHOULDER.rest : undefined);
    const q = lifted(
      pose,
      s,
      [at, ax],
      1,
      kind,
      false,
      // The rail gun's goes to the ready's too, and only then; the rocket launcher's down under it.
      kind == 5
        ? [
            unit(
              [0, 1, 2].map(
                i =>
                  x[i] * (elb[0] + life!.right[0]) +
                  u[i] * elb[1] +
                  f[i] * (elb[2] + life!.right[1]),
              ) as Vec3,
            ),
            1,
          ]
        : kind == 3 || (kind == 2 && tight > 0)
          ? [
              unit([0, 1, 2].map(i => x[i] * tuck[0] + u[i] * tuck[1] + f[i] * tuck[2]) as Vec3),
              kind == 3 ? 1 : tight,
            ]
          : undefined,
    );
    s = solve(q);
    // The flak shotgun's fore-end tips down with the barrels as it is broken open.
    const [held, g, up] = foregrip(s.pos[J.HAND_R], s.rot[J.HAND_R], kind, swapOf(p));
    // On the shoulder the left hand shifts along the front grip as he goes (shoulder.ts alive().slide).
    const fore = life
      ? add(held, unit(sub(held, s.pos[J.HAND_R])).map(v => v * life.slide) as Vec3)
      : held;
    // The rail gun's front grip, as thin as its rear one, in the same open hold.
    const [len, palm] = kind == 4 ? FLAK_HOLD : up ? RIFLE_HOLD : LONG_HOLD;
    const sh = s.pos[J.ARM_L];
    // The rail gun's grip is taken from the shoulder's side and a little from over the elbow, as
    // a free hand takes a handle (wield()), the shoulder left where it is.
    const near = unit(sub(fore, sh));
    const over = unit(sub(pole, g.map(v => v * dot(pole, g)) as Vec3));
    // A handguard (the rifle's, the flak shotgun's fore-end) lies across the palm on a slant
    // (FORE_TILT), the fingers leading on the forearm's line, so the wrist stays straight (the
    // report had it 45 degrees toward the little finger). The rocket launcher's upright grip is
    // taken from over it (ROCKET_TILT). The elbow goes down under the gun (FORE_DOWN) in wield()
    // itself, so the arm's frames lie on its bend, not wrung.
    // The rail gun's own is taken squarer as it hangs at the ready (GUN_READY.square).
    const slant =
      FORE_TILT[kind] ?? (kind == 2 && tight ? GUN_READY.square * tight + S0 * (1 - tight) : 0);
    wield(
      q,
      s,
      J.ARM_L,
      fore,
      g,
      life
        ? // In the chest's frame, as the right elbow's: the arm goes with the trunk.
          turn(s.rot[J.CHEST], [-px + life.left[0], -pu, pf - life.left[1]])
        : pole,
      up ?? (near.map((v, i) => v - 0.3 * over[i]) as Vec3),
      [len, palm],
      kind == 5 ? ROCKET_TILT : slant ? [Math.sin(slant), Math.cos(slant)] : undefined,
      false,
      // At the hip the fore-end is out at an arm's length: the shoulder comes forward to it.
      kind == 4,
      FORE_DOWN,
    );
    const hand = solve(q).rot[J.HAND_L];
    // Where the hand's turn puts the wrist, in reach or not, from the shoulder.
    const [fing, back] = [turn(hand, [0, -1, 0]), turn(hand, [1, 0, 0])];
    return {
      q,
      far: Math.hypot(...fore.map((v, i) => v - fing[i] * len - back[i] * palm - sh[i])),
    };
  };
  // The least turn that bends the left arm enough, by the secant. Seated, the trunk is square
  // to the seat unless the arm needs it.
  // At the hip the trunk turns only as far as the left arm needs: no rifleman's bladed stance.
  // On the shoulder it turns by ROCKET_SHOULDER.turn and its drift (a weight shift), the left arm
  // reaching as it may: solved each frame, the turn swung the trunk and both arms with each breath.
  const least = riding ? 0 : life ? ROCKET_SHOULDER.turn + life.yaw : kind >= 4 ? 0 : BLADED[0];
  let [t0, h0] = [0, hold(least)];
  let [t, h] = [least, h0];
  // At the hip the left arm goes out nearly straight to the fore-end, the trunk square.
  const bent = kind == 4 ? HIP_REACH : kind == 5 ? ROCKET_SHOULDER.reach : BENT;
  for (let i = 0; i < 4 && (i ? Math.abs(h.far - bent) > 2e-3 : h.far > bent); i++) {
    const slope = i ? (h.far - h0.far) / (t - t0 || 1) : -0.3;
    [t0, h0] = [t, h];
    t = Math.min(Math.max(t + (bent - h.far) / Math.min(slope, -0.05), least), BLADED[1]);
    h = hold(t);
  }
  // Staggering from a bump the left hand lets go of the grip (stance.ts): the trunk does not turn for it.
  const free = Math.min(1, balanceOf(r.gait.stagger));
  const posed = beats
    ? hold((t * (1 - CRADLE.square * beats[0]) + beats[2]) * (1 - free), beats).q
    : free > 0
      ? hold(t * (1 - free)).q
      : h.q;
  // The head laid into the rocket launcher's sight.
  if (kind == 5) {
    sighted(posed, r);
  }
  return posed;
};

/** How much of the run's pump the Hunter's guard gives way to at `speed`, 0 walking to 1 running. */
export const pumping = (speed: number) => ease((speed - 1.5) / (RUN_SPEED - 2.5));

/** Under this speed (m/s) a swordsman steps into his cuts, the more the slower; on the move his gait has his feet. */
const STEP_UNDER = 1.6;
/** The share of the trunk's twist his spine leaves to his hips when he steps into it. */
const TURNED = 0.16;
/** How much of the trunk's turn the neck and the head take back through a cut. */
const HEADED = [0.42, 0.3];
/**
 * The pose with the katana in both hands: in the guard, or in a cut, which is the first person's cut
 * seen from the runner's eye (the share `e` of it, so that it is drawn from the guard and back to
 * it), and the trunk twisting, bending and leaning through it (trunk()).
 */
export const brandish = (
  from: Pose,
  state: PlayerState,
  swung: number,
  ph: number,
  t = 0,
  parry = Infinity,
  oneHand = false,
  /** The guard of one standing ready (ready/blade.ts), its share `k`. */
  held?: typeof HELD,
  /** How this cut comes from the last one and goes into the next (katana/flow.ts). */
  flow?: Flow,
  /** His held guard, the hits on it, and his own cut parried (katana/ward/). */
  ward?: Ward,
): Pose => {
  // Parried, his cut stops where it is and goes out of him as his blade is flung aside.
  const wide = swung < 0 && thrown(ward) ? ward : undefined;
  const ebb = wide ? spent(wide) : 1;
  const prog = wide && ebb > 0 ? wide.prog : swung;
  const p = wide ? { ...state, cut: wide.cut } : state;
  const e = ebb * engaged(prog, flow);
  const k = poised(p, Math.max(prog, 0), t, flow);
  // A parry snaps the blade across from whatever hold it is in, and holds its line (clasp()).
  const pe = parrying(parry);
  const base = oneHand ? HUNT : CARRY;
  const at_ = held?.k ?? 0;
  // The Hunter's claws hang with his arms instead (below).
  const rest = held && !oneHand ? held.hold : base;
  const g = deflect(
    base.map((b, i) => {
      const v = b + (rest[i] - b) * at_;
      return v + (k[i] - v) * e;
    }),
    pe,
    DEFLECT_LOW,
  );
  const up = warded(ward, PART_HANDS, swung);
  wardHold(g, ward, SEEN, swung);
  g[1] += 0.02 * Math.sin(TAU * ph) * (1 - e);
  // A cut turns the whole body on its feet with a share of the trunk's twist.
  /** The trunk's twist, bend and lean `by` of the swing ahead of the hands, or late (LEADS). */
  const trunk = (by: number): number[] => {
    const at = shifted(prog, by);
    const w = ebb * engaged(at, flow);
    return prog < 0 ? [0, 0, 0] : bent(p, at, flow).map(v => v * w);
  };
  // The Hunter's blades cut from his crouch as one, and an execution too: no lead.
  const one = oneHand || !!flow?.exec;
  const [hips, waist, , neck, head] = one ? [0, 0, 0, 0, 0] : LEADS;
  const [tw, sweep, ln] = wardTrunk(ward, CHEST, swung, trunk(0));
  /** How much the Hunter's arms hang as the stance has them, standing ready (ready/trunk.ts). */
  const hung = oneHand ? at_ * (1 - e) * (1 - pe) : 0;
  // The Hunter hunched over his guard, upright as he stands ready.
  const bd = sweep + (oneHand ? HUNCH * (1 - e) * (1 - hung) : 0);
  const spin = SWAY * tw;
  let pose: Pose = { ...from, yaw: from.yaw + spin };
  // The Hunter running: his guard gives way to the run (RUN_GUARD), the fists low, each swinging
  // against its leg, the right one ahead as the left foot lands (phase 0). Not through a cut.
  const run = oneHand ? pumping(Math.hypot(p.vx, p.vz)) * (1 - e) * (1 - at_) : 0;
  const sw = Math.cos(TAU * ph);
  const walk = oneHand ? Math.min(Math.hypot(p.vx, p.vz) / 1.2, 1) * (1 - run) * (1 - e) : 0;
  const pumped = PUMP_TWIST * sw * (run + STEP[2] * walk);
  // The hands go round with the chest's whole twist and down and up with its bend.
  const [r, u, f] = basis(
    p.yaw + spin + (1 - SWAY) * tw,
    Math.max(p.pitch, -BOW) * Math.max(e, 0.5 * up) - 0.6 * bd,
  );
  /** The camera's space at the eye (right, up, forward) to the world. */
  const turn = ([a, b, c]: number[]): Vec3 => [
    r[0] * a + u[0] * b + f[0] * c,
    r[1] * a + u[1] * b + f[1] * c,
    r[2] * a + u[2] * b + f[2] * c,
  ];
  const rot = pose.rot.slice();
  pose = { ...pose, rot };
  // Standing, he steps into the cut (stepping()).
  const planted =
    prog < 0 || one || p.mode !== MODE.GROUND || p.lock || (p.stun > 0 && !wide) || p.down
      ? 0
      : ebb * (1 - ease(Math.hypot(p.vx, p.vz) / STEP_UNDER));
  const low = Math.abs(warded(ward, PART_HIPS, swung));
  const stood = planted > 0 || low > 0.002 ? solve(from) : undefined;
  if (stood && ward && low > 0.002) {
    // His weight sinks into the guard, the feet where the gait has them.
    const hips = wardHips(ward, swung, Math.hypot(p.vx, p.vz));
    pose = footwork(pose, stood, p.yaw, hips, 1, wardTrunk(ward, WAIST, swung, [0, 0, 0])[0]);
  }
  if (stood && planted > 0) {
    pose = stepping(pose, stood, p.yaw, p.cut ?? 0, prog, planted, trunk(hips)[0], flow);
  }
  const q = { ...pose, rot };
  // The trunk twists, bends and leans through the cut (trunk()), the chest more than the waist,
  // which leads it.
  const [wt, wb, wl] = wardTrunk(ward, WAIST, swung, trunk(waist));
  const share = 1 - TURNED * planted;
  for (const [j, k, a, b, c] of [
    [J.SPINE, 0.4, wt * share, wb + bd - sweep, wl],
    [J.CHEST, 0.6, tw * share, bd, ln],
  ]) {
    rot[j] = mul(
      rot[j],
      mul(
        mul(axis([0, 1, 0], a * k + pumped * k), axis([1, 0, 0], -b * k)),
        axis([0, 0, 1], c * k),
      ),
    );
  }
  if (prog >= 0 && !one && !p.lock) {
    // His eyes stay on the foe: the neck, then the head, take back most of the trunk's turn, late.
    for (const [j, by, k] of [
      [J.NECK, neck, HEADED[0]],
      [J.HEAD, head, HEADED[1]],
    ]) {
      const [a, b, c] = trunk(by);
      rot[j] = mul(
        mul(axis([0, 1, 0], -k * a), mul(axis([1, 0, 0], k * b), axis([0, 0, 1], -k * c))),
        rot[j],
      );
    }
  }
  if (Math.abs(up) > 0.002) {
    // So do they in the guard, whatever the cut on it does to his trunk.
    for (const [j, part, k] of [
      [J.NECK, NECK, WARD_HEADED[0]],
      [J.HEAD, HEAD, WARD_HEADED[1]],
    ]) {
      const [a, b, c] = wardTrunk(ward, part, swung, [0, 0, 0]);
      rot[j] = mul(
        mul(axis([0, 1, 0], -k * a), mul(axis([1, 0, 0], k * b), axis([0, 0, 1], -k * c))),
        rot[j],
      );
    }
  }
  // The head stays on his look as the chest turns with the pump.
  rot[J.NECK] = mul(axis([0, 1, 0], -pumped), rot[J.NECK]);
  const s = solve(q);
  // The eye of the head, which a run leans forward and the trunk carries: the hands go with it.
  const eye = s.pos[J.HEAD];
  // Both hands round the grip, the left one BEHIND the right, the elbows down and out, the wrists
  // straight: the katana and the fists go as one piece where the arms hold it (clasp()).
  const live = oneHand ? (1 - e) * (1 - run) : 0;
  /** A fist's place from the eye, from its guard `h`, on the `side` (1 right, -1 left). */
  const guard = (h: number[], side: number): Vec3 => {
    const w = (i: number) =>
      GUARD_DRIFT[i][1] * Math.sin(TAU * GUARD_DRIFT[i][0] * t + 1.9 * i + 1.3 * side) * live;
    return [
      h[0] + w(0),
      h[1] + w(1) + STEP[1] * Math.cos(TAU * (ph - 0.1)) * side * walk,
      h[2] + w(2) + STEP[0] * sw * side * walk,
    ];
  };
  const at = add(eye, turn(guard(g, 1)));
  const dir = unit(turn(g.slice(3, 6)));
  shrug(q, s, J.ARM_R, at);
  const poles: [Vec3, Vec3] = [turn([0.5, -1, -0.35]), turn([-0.5, -1, -0.35])];
  if (oneHand) {
    // The claw rides the forearm: each fist straight in line with its arm (the user, 2026-11-24),
    // the wrist left as the pose has it rather than turned onto a handle as wield() does. The
    // left hand up in the guard too, at the right one's height beside it, held there through a cut.
    reach(q, solve(q), J.ARM_R, at, poles[0]);
    const off = [HUNT[0] - OFF_HAND, HUNT[1] - LEFT[0] * live, HUNT[2] - LEFT[1] * live];
    const left = add(eye, turn(guard(off, -1)));
    shrug(q, s, J.ARM_L, left);
    reach(q, solve(q), J.ARM_L, left, poles[1]);
    if (held && hung) {
      // Standing ready his arms hang from the shoulders as the stance has them, the blades flexed.
      [J.ARM_L, J.ARM_R].forEach((a, i) => {
        for (let j = a - 1; j < a + 3; j++) {
          rot[j] = slerp(rot[j], from.rot[j], hung);
        }
        rot[a + 2] = mul(rot[a + 2], axis([1, 0, 0], held.wrist[i] * hung));
      });
    }
    if (run > 0.002) {
      const speed = Math.hypot(p.vx, p.vz);
      for (const [a, side] of [
        [J.ARM_R, 1],
        [J.ARM_L, -1],
      ]) {
        rot[a - 1] = slerp(rot[a - 1], from.rot[a - 1], run);
        kit.hunter
          .swing(side, ph, speed)
          .forEach((to, i) => (rot[a + i] = slerp(rot[a + i], to, run)));
      }
    }
    return q;
  }
  shrug(q, s, J.ARM_L, add(at, dir.map(v => -BEHIND * v) as Vec3));
  const [grip, d, right, left] = clasp(
    solve(q),
    at,
    dir,
    poles,
    0.1 * (1 - 0.98 * Math.min(Math.max(pe, up), 1)),
  );
  wield(q, s, J.ARM_R, grip, d, poles[0], right);
  wield(
    q,
    s,
    J.ARM_L,
    add(grip, d.map(v => -BEHIND * v) as Vec3),
    d,
    poles[1],
    left,
    KATANA_LEFT,
    KATANA_TILT,
    true,
    // Leaning into a sprint, a cut across the body brings the fists to the left shoulder: it backs
    // the last 2 cm rather than the hand leave the grip.
    prog >= 0,
  );
  return wide ? flungOpen(q, wide) : q;
};
