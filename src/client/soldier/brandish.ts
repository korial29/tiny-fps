// How a swordsman holds and swings his katana, seen from without (stance.ts), beside the guns' carries (carry.ts).
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { KATANA_LEFT, KATANA_TILT, reach, shrug } from '../body/reach';
import { clasp, wield } from '../body/wield';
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
import { add, basis, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { ease } from '../gait/maths';
import { JOINT as J, axis, mul, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import type { HELD } from '../ready/blade';

import { CARRY, OFF_HAND, HUNT, HUNCH, GUARD_DRIFT, LEFT, PUMP_TWIST, STEP } from './data/carry';
import { kit } from '../classes/kit';
import { pumping } from './carry';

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
