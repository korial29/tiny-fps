import { RUN_SPEED } from '../../shared/constants/core';
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { KATANA_LEFT, KATANA_TILT, reach, shrug } from '../body/reach';
import { clasp, wield } from '../body/wield';
import { inv } from '../body/constants';
import { FLAK_STEPS } from '../gun/flak';
import { LONG_HOLD, kindOf } from '../gun/kinds';
import { RIFLE_HOLD, RIFLE_TILT } from '../gun/rifle';
import { foregrip, span, swapOf } from '../gun/reload';
import { shouldered } from '../gun/held';
import { BEHIND } from '../katana/constants';
import { BOW, DEFLECT_LOW, deflect, parrying } from '../katana/poses';
import { SWAY, bent, poised } from '../katana/progress';
import { add, basis, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { swing } from '../hunter/motion';
import { JOINT as J, PARENT, axis, mul, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { lifted } from './animate';
import { checking } from './check';
import { far } from './common';
import type { Runner } from './types';

/**
 * A long gun's butt plate in the hollow of the right shoulder: from the shoulder joint, in the
 * chest's frame (to its right, up, back). The gun goes from there along the look, so it is
 * shouldered whatever the pitch (the user, 2026-11-10: it hung across the belly).
 */
export const POCKET: Vec3 = [-0.025, -0.01, -0.13];
/**
 * Where the flak shotgun's stock pad sits at the hip, from the pelvis: to the right, up, ahead
 * (metres, the body's frame on its heading), so that the right forearm lies over the stock.
 */
const HIP: Vec3 = [0.2, 0.14, 0.16];
/**
 * How far it swings at a run's stride (metres to the right, up and ahead), and how far its barrels
 * sway across (radians); a walk swings it in proportion, and it dips a little at speed.
 */
const HIP_SWAY = [0.025, 0.025, 0.06, 0.09];
/**
 * A shot's recoil at the hip (the user, 2026-12-01: much more): the seconds it lasts, how far it
 * throws the gun back and up (metres) and its muzzle up (the tangent, about 25 degrees).
 */
const HIP_KICK = [0.28, 0.12, 0.05, 0.47];
/**
 * The flak shotgun broken open to reload, as in the own view (body/aim.ts FLAK_OPENED): its pad
 * brought in toward the belly and up (metres to the right, up, ahead), its muzzles up a little and to the
 * right (tangents; the barrels drop off it), so that the left hand lies flat on its breech; and its flick shut at the end,
 * the muzzles thrown up (the tangent at the peak).
 */
export const HIP_OPEN = { at: [-0.08, 0.14, 0.02], down: -0.05, right: 0.4, flick: 0.5 };
/**
 * Where the rocket launcher's grip is at the hip, from the pelvis, as HIP: the forearm level under
 * its body, the elbow behind it.
 */
const ROCKET_HIP: Vec3 = [0.22, 0.18, 0.29];
/** The flak shotgun's stock pad in its own space (flak/fixed.ts BOTTOM and TOP's last points). */
const FLAK_PAD: Vec3 = [0, -0.048, 0.067];
/** How much further ahead the butt is when the gun points straight up or down the chest: its plate, on end, clear of it. */
const TIPPED = 0.05;
/**
 * How far the chest turns to the right behind a shouldered gun, the left shoulder toward its front
 * grip, at least and at most: a rifleman's bladed stance, radians.
 */
const BLADED = [0.5, 1.25];
/** The share of the barrel's pitch the trunk leans with. */
const LEAN = 0.6;
/**
 * How far the left wrist is from its shoulder at most, which the trunk turns for: the elbow bent
 * under 120 degrees under the gun, the shoulder left where it is (the user, 2026-11-10: the arm
 * stretched and pulled the shoulder out to reach the grip).
 */
const BENT = 0.47;
/** The same at the hip, the flak shotgun's: the left arm out further, under a squarer trunk. */
const HIP_REACH = 0.6;
/** The low ready of a sprint: the barrel this far under the horizon and to the left of the look, the butt still in the shoulder. */
const LOW = [0.6, 0.35];
export const ease = (v: number) => (v = Math.min(Math.max(v, 0), 1)) * v * (3 - 2 * v);
/** How far down a long gun goes to rest it a moment standing still (CHECK), of the low ready. */
const RESTED = 0.75;
/**
 * How far a runner has his long gun down to the low ready, 0 to 1: in a sprint, or a moment
 * standing still, when he is not firing.
 */
export const lowered = (r: Runner): number =>
  Math.max(
    ease((Math.hypot(r.p.vx, r.p.vz) - RUN_SPEED - 0.5) / 1.5) * (1 - r.aim),
    RESTED * checking(r),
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
  const d = basis(p.yaw + LOW[1], -LOW[0])[2];
  const way = unit([0, 1, 2].map(i => look[i] + (d[i] - look[i]) * low) as Vec3);
  const riding = p.mode == MODE.RIDE;
  const bow = riding ? 0 : LEAN * Math.asin(way[1]);
  const lean = axis(x, bow / 2);
  // The rocket launcher at the hip goes with the trunk's lean, so that both hands stay on it.
  const hung = axis(x, kind == 5 ? bow : 0);
  const ahead = far(p);
  const pole = [0, 1, 2].map(i => -0.4 * x[i] - u[i] - 0.2 * f[i]) as Vec3;
  /** The trunk turned by `turned`, the gun shouldered in the right hand; the left hand's place on it, and how far its wrist is from its shoulder. */
  const hold = (turned: number) => {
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
    let s = solve(pose);
    pose.rot[J.NECK] = mul(inv(s.rot[J.CHEST]), s0.rot[J.NECK]);
    const spine = turn(s.rot[J.CHEST], [0, 1, 0]);
    const tipped = Math.abs(way[0] * spine[0] + way[1] * spine[1] + way[2] * spine[2]);
    // The flak shotgun at the hip (the user, 2026-12-01: a sawed-off's hold): its stock's pad
    // tucked by the right hip under the forearm, its barrels level ahead, on the shot as it fires.
    // It swings with the stride (the user, 2026-12-01: the walk was stiff): ahead and back with
    // the right leg, up at each footfall's push, and its barrels sway across, more at speed.
    // So is the rocket launcher, its body over the forearm.
    const hip = kind >= 4;
    const hipAt = kind == 5 ? ROCKET_HIP : HIP;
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
          turn(
            hung,
            [0, 1, 2].map(i => x[i] * swing[0] + u[i] * swing[1] + f[i] * swing[2]) as Vec3,
          ),
        )
      : add(
          s.pos[J.ARM_R],
          turn(s.rot[J.CHEST], [POCKET[0], POCKET[1], POCKET[2] - TIPPED * tipped]),
        );
    // The flak shotgun's barrels stay level; the rocket launcher follows the look up and down.
    const ahead30 = kind == 5 ? look : f;
    const level = hip
      ? ([0, 1, 2].map(
          i =>
            butt[i] +
            30 * ahead30[i] +
            HIP_SWAY[3] * 30 * sw * stride * x[i] -
            30 * 0.06 * stride * u[i],
        ) as Vec3)
      : ahead;
    const to = [0, 1, 2].map(
      i => (level[i] + (r.focus[i] - level[i]) * r.aim) * (1 - low) + (butt[i] + 30 * d[i]) * low,
    ) as Vec3;
    if (kick > 0 || open > 0 || flick > 0) {
      const far = Math.hypot(...sub(to, butt));
      const lift = HIP_KICK[3] * kick - HIP_OPEN.down * open + HIP_OPEN.flick * flick;
      [0, 1, 2].forEach(i => (to[i] += far * (u[i] * lift + x[i] * HIP_OPEN.right * open)));
    }
    const [at, ax] = hip
      ? shouldered(butt, to, x, u, kind, kind == 5 ? [0, 0, 0] : FLAK_PAD)
      : shouldered(butt, to, side, top, kind);
    const q = lifted(pose, s, [at, ax], 1, kind);
    s = solve(q);
    // The flak shotgun's fore-end tips down with the barrels as it is broken open.
    const [fore, g, up] = foregrip(s.pos[J.HAND_R], s.rot[J.HAND_R], kind, swapOf(p));
    // The rail gun's front grip, as thin as its rear one, in the same open hold.
    const [len, palm] = up ? RIFLE_HOLD : LONG_HOLD;
    const sh = s.pos[J.ARM_L];
    // The rail gun's grip is taken from the shoulder's side and a little from over the elbow, as
    // a free hand takes a handle (wield()), the shoulder left where it is.
    const near = unit(sub(fore, sh));
    const over = unit(sub(pole, g.map(v => v * dot(pole, g)) as Vec3));
    wield(
      q,
      s,
      J.ARM_L,
      fore,
      g,
      pole,
      up ?? (near.map((v, i) => v - 0.3 * over[i]) as Vec3),
      [len, palm],
      up ? RIFLE_TILT : undefined,
    );
    // The elbow down under the gun, the hand as it holds: not out along the fingers.
    const held = solve(q);
    const hand = held.rot[J.HAND_L];
    reach(q, held, J.ARM_L, held.pos[J.HAND_L], pole);
    q.rot[J.HAND_L] = mul(inv(solve(q).rot[J.FOREARM_L]), hand);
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
  const least = riding || kind >= 4 ? 0 : BLADED[0];
  let [t0, h0] = [0, hold(least)];
  let [t, h] = [least, h0];
  // At the hip the left arm goes out nearly straight to the fore-end, the trunk square.
  const bent = kind == 4 ? HIP_REACH : BENT;
  for (let i = 0; i < 4 && (i ? Math.abs(h.far - bent) > 2e-3 : h.far > bent); i++) {
    const slope = i ? (h.far - h0.far) / (t - t0 || 1) : -0.3;
    [t0, h0] = [t, h];
    t = Math.min(Math.max(t + (bent - h.far) / Math.min(slope, -0.05), least), BLADED[1]);
    h = hold(t);
  }
  return h.q;
};

/**
 * The katana in a swordsman's middle guard (the user, 2026-11-10: stand like a samurai): both
 * hands on the grip a fist before the navel, on the body's middle, the blade rising ahead toward a
 * foe's throat. The guard's numbers (see katana.ts) from the eye.
 */
const CARRY = [-0.02, -0.5, 0.26, 0, 0.45, 0.89];
/** How far left of the right hand the Hunter's left one is in his guard (brandish()), metres. */
const OFF_HAND = 0.26;
/**
 * The Hunter's guard, as CARRY: the claw higher and further ahead than a katana's grip, a
 * predator's (the user, 2026-11-24: more aggressive), its blades rising toward a foe.
 */
const HUNT = [0, -0.36, 0.42, 0, 0.6, 0.8];
/** How far the Hunter's trunk bends forward over his guard, radians (none through a cut). */
const HUNCH = 0.2;
/**
 * The Hunter's guard alive (the user, 2026-11-30: too stiff): each fist drifts on slow waves of
 * its own, to the side, up and ahead (hertz, metres), and the left one waits LEFT lower and nearer
 * than the right, not its mirror.
 */
const GUARD_DRIFT = [
  [0.13, 0.035],
  [0.3, 0.03],
  [0.1, 0.05],
];
const LEFT = [0.04, 0.06];
/**
 * Running, his guard gives way to a man's arm swing (swing() in hunter/motion.ts: the user,
 * 2026-11-30, the left arm hung straight from fists placed for the runner's shorter arms), and the
 * chest turns PUMP_TWIST after the fist that goes ahead (radians).
 */
const PUMP_TWIST = 0.1;
/**
 * Walking, his guard goes with his steps (the user, 2026-11-30: a slight movement at a slow
 * walk): each fist STEP[0] ahead and STEP[1] up as its leg goes back, and as far the other way
 * (metres), and STEP[2] of the run's turn of the chest.
 */
const STEP = [0.07, 0.03, 0.6];
/** How much of the run's pump the Hunter's guard gives way to at `speed`, 0 walking to 1 running. */
export const pumping = (speed: number) => ease((speed - 1.5) / (RUN_SPEED - 2.5));

/**
 * The pose with the katana in both hands: in the guard, or in a cut, which is the first person's cut
 * seen from the runner's eye (the share `e` of it, so that it is drawn from the guard and back to
 * it), and the trunk twisting, bending and leaning through it (trunk()).
 */
export const brandish = (
  from: Pose,
  p: PlayerState,
  prog: number,
  ph: number,
  t = 0,
  parry = Infinity,
  oneHand = false,
): Pose => {
  const e = prog < 0 ? 0 : ease(prog * 6) * ease((1 - prog) * 5);
  const k = poised(p, Math.max(prog, 0), t);
  // A parry snaps the blade across from whatever hold it is in, and holds its line (clasp()).
  const pe = parrying(parry);
  const base = oneHand ? HUNT : CARRY;
  const g = deflect(
    base.map((v, i) => v + (k[i] - v) * e),
    pe,
    DEFLECT_LOW,
  );
  g[1] += 0.02 * Math.sin(TAU * ph) * (1 - e);
  // A cut turns the whole body on its feet with a share of the trunk's twist.
  const [tw, sweep, ln] = prog < 0 ? [0, 0, 0] : bent(p, prog).map(v => v * e);
  // The Hunter hunched over his guard.
  const bd = sweep + (oneHand ? HUNCH * (1 - e) : 0);
  const spin = prog < 0 ? 0 : SWAY * tw;
  const pose = { ...from, yaw: from.yaw + spin };
  // The Hunter running: his guard gives way to the run (RUN_GUARD), the fists low, each swinging
  // against its leg, the right one ahead as the left foot lands (phase 0). Not through a cut.
  const run = oneHand ? pumping(Math.hypot(p.vx, p.vz)) * (1 - e) : 0;
  const sw = Math.cos(TAU * ph);
  const walk = oneHand ? Math.min(Math.hypot(p.vx, p.vz) / 1.2, 1) * (1 - run) * (1 - e) : 0;
  const pumped = PUMP_TWIST * sw * (run + STEP[2] * walk);
  // The hands go round with the chest's whole twist and down and up with its bend.
  const [r, u, f] = basis(p.yaw + spin + (1 - SWAY) * tw, Math.max(p.pitch, -BOW) * e - 0.6 * bd);
  /** The camera's space at the eye (right, up, forward) to the world. */
  const turn = ([a, b, c]: number[]): Vec3 => [
    r[0] * a + u[0] * b + f[0] * c,
    r[1] * a + u[1] * b + f[1] * c,
    r[2] * a + u[2] * b + f[2] * c,
  ];
  const rot = pose.rot.slice();
  const q = { ...pose, rot };
  // The trunk twists, bends and leans through the cut (trunk()), the chest more than the waist.
  for (const [j, k] of [
    [J.SPINE, 0.4],
    [J.CHEST, 0.6],
  ]) {
    rot[j] = mul(
      rot[j],
      mul(
        mul(axis([0, 1, 0], tw * k + pumped * k), axis([1, 0, 0], -bd * k)),
        axis([0, 0, 1], ln * k),
      ),
    );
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
    const rest = [HUNT[0] - OFF_HAND, HUNT[1] - LEFT[0] * live, HUNT[2] - LEFT[1] * live];
    const left = add(eye, turn(guard(rest, -1)));
    shrug(q, s, J.ARM_L, left);
    reach(q, solve(q), J.ARM_L, left, poles[1]);
    if (run > 0.002) {
      const speed = Math.hypot(p.vx, p.vz);
      for (const [a, side] of [
        [J.ARM_R, 1],
        [J.ARM_L, -1],
      ]) {
        rot[a - 1] = slerp(rot[a - 1], from.rot[a - 1], run);
        swing(side, ph, speed).forEach((to, i) => (rot[a + i] = slerp(rot[a + i], to, run)));
      }
    }
    return q;
  }
  shrug(q, s, J.ARM_L, add(at, dir.map(v => -BEHIND * v) as Vec3));
  const [grip, d, right, left] = clasp(solve(q), at, dir, poles, 0.1 * (1 - 0.98 * pe));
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
  );
  return q;
};
