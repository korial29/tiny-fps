import { BLOW, EXEC, GLORY_TICKS } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { floored } from '../../shared/physics';
import { CUT, MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { arc, reach } from '../body/reach';
import { BITE, devour, stowed } from '../body/motion';
import { wield } from '../body/wield';
import { along } from '../body/reach';
import { FLAK_PUSH, flakPush, pushWith } from '../body/weapons';
import { wrestle } from '../duel/wrestle';
import { FEAST } from '../xeno/feast/constants';
import { footing } from '../ragdoll/footing';
import { posed } from '../ragdoll/create';
import { HOOK, JAB, LUNGE, SIDE, TAIL_BLOW, armOf } from '../gait/fists';
import { shafted } from './harpoon';
import { BROUGHT, axes, grip, handOf, loadFrame, span, swapOf } from '../gun/reload';
import { FLAK_FETCH, FLAK_STEPS } from '../gun/flak';
import { aimed } from '../gun/held';
import { kindOf } from '../gun/kinds';
import { SLASH_TOP } from '../katana/keys';
import { NOCK_TICKS } from '../../shared/ninja/constants';
import { chargeOf, reloadOf } from '../ninja/eased';
import { bombIn, THROWN, hookIn } from '../ninja/wind';
import { add, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { fetched, pouchAt } from './pouch';
import { JOINT as J, REST, RESTS, axis, mul, rest, slerp, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import { FLINCH, lifted } from './animate';
import { convulse } from '../tesla/convulse';
import { brandish, carried, ease } from './carry';
import { checking, inspected } from './check';
import { driving } from './grasp';
import { SEATED } from './runner';
import type { Runner } from './types';
import { FOOT_TIP } from '../xeno/data/limbs';
import { FOOT_UP } from '../xeno/data/fours';
import { DISC_DRAW } from '../hunter/data/disc';
import { kit } from '../classes/kit';

/**
 * Appends a runner at level of detail `lod` (see body(): 0 far, 1 near, 3 close; its weapon is near
 * when the runner is close): the jacket in `color` (r, g, b), dark
 * trousers, skin, hair in his own colour (hairOf()) and light shoes, posed by its gait. A dash trails a few glowing streaks.
 */
/**
 * The xenomorph's crouch over the gait's pose: the back bent forward and the head held up level, and
 * on a floor the hips lower with the heels lifted off it, the balls of the feet where they were:
 * the legs read as an animal's: the hips a little higher, the foot's long bone near upright over its
 * ball, the bones straight (the user, 2026-11-15: a deeper crouch bowed the legs into an arc).
 */
/** Where the ankle stands over the ball once the foot is tipped FOOT_UP: up, and behind it. */
/** Over this the weapon is all put away (Runner.stow), under one less it is all in hand. */
const STOWED = 0.99;

const ANKLE = [
  -(FOOT_TIP[1] * Math.cos(FOOT_UP) + FOOT_TIP[2] * Math.sin(FOOT_UP)),
  FOOT_TIP[1] * Math.sin(FOOT_UP) - FOOT_TIP[2] * Math.cos(FOOT_UP),
];

const prowl = (pose: Pose, s: ReturnType<typeof solve>, p: PlayerState, slid = 0): Pose => {
  const rot = pose.rot.slice();
  const X: Vec3 = [1, 0, 0];
  // Bent, but not squat (the user, 2026-11-15): the neck clear. The head a little lower than the
  // look, the face tipped down at the foe (the user, 2026-11-25: held too high, it lacked menace).
  rot[J.SPINE] = mul(rot[J.SPINE], axis(X, -0.2));
  rot[J.CHEST] = mul(rot[J.CHEST], axis(X, -0.16));
  rot[J.NECK] = mul(rot[J.NECK], axis(X, 0.06));
  rot[J.HEAD] = mul(rot[J.HEAD], axis(X, -0.16));
  // Out of a blow, the upper arms hang lower than the runner's guard, the elbows still bent so the
  // claws point ahead: raised forward, the shoulder's skin pinched into a fold (the user, 2026-11-15).
  // A swing of the bone the shortest way toward hanging, its twist about itself kept: a blend of the
  // whole turn toward rest undid the twist too, and wrung the arm at the shoulder.
  if (!p.swing) {
    for (const a of [J.ARM_L, J.ARM_R]) {
      const bone = REST[a + 1];
      const now = turn(rot[a], bone);
      const k = 0.45;
      const want: Vec3 = [0, 1, 2].map(i => now[i] * (1 - k) + bone[i] * k) as Vec3;
      rot[a] = mul(arc(now, want), rot[a]);
    }
  }
  const q: Pose = { ...pose, rot };
  if (p.mode != MODE.GROUND && p.mode != MODE.CROUCH) {
    return q;
  }
  // Out of a slide the crouch comes in as the slide's legs go (Gait.slid): its legs, still
  // folded under, are not reached onto their balls at once.
  const k = 1 - slid;
  if (k < 0.002) {
    return q;
  }
  const was = q.rot.slice();
  q.hips = [pose.hips[0], pose.hips[1] + 0.06 * k, pose.hips[2]];
  const t = solve(q);
  const [fx, , fz] = basis(pose.yaw, 0)[2];
  for (const [thigh, foot, toe] of [
    [J.THIGH_L, J.FOOT_L, J.TOE_L],
    [J.THIGH_R, J.FOOT_R, J.TOE_R],
  ]) {
    // The long bone of the foot near upright over the ball, which stays where the gait put it: a third
    // segment to the leg (the user, 2026-11-15: longer legs); the toes flat on the floor ahead.
    const b = s.pos[toe];
    reach(
      q,
      t,
      thigh,
      [b[0] - fx * ANKLE[1], b[1] + ANKLE[0], b[2] - fz * ANKLE[1]],
      [fx, 0, fz],
      true,
    );
    q.rot[foot] = mul(q.rot[foot], axis(X, -FOOT_UP));
    q.rot[toe] = mul(q.rot[toe], axis(X, FOOT_UP));
  }
  if (k < 1) {
    for (let j = J.THIGH_L; j <= J.TOE_R; j++) {
      q.rot[j] = slerp(was[j], q.rot[j], k);
    }
  }
  return q;
};

/**
 * The xenomorph threatening, for the menu's picture (the user, 2026-11-16: an offensive posture):
 * bent lower over the prowl, the head pushed forward at the camera, the arms raised forward, the
 * elbows bent so the claws open ahead of the chest.
 */
const menace = (pose: Pose, bite = 0): Pose => {
  const X: Vec3 = [1, 0, 0];
  const rot = pose.rot.slice();
  // The spine, the chest, the neck and the head, joints in a row; a glory kill's bite (devour())
  // draws the neck and the head back, then drives them down into the prey.
  [-0.12, -0.1 - 0.3 * Math.abs(bite), 0.18 + bite, 0.08 + 0.6 * bite].forEach(
    (v, i) => (rot[J.SPINE + i] = mul(rot[J.SPINE + i], axis(X, v))),
  );
  // About x alone, in the parent's frame: the two arms' frames are mirrored, so a turn about
  // another axis sent one out and the other in.
  for (const a of [J.ARM_L, J.ARM_R]) {
    rot[a] = mul(axis(X, 0.68), rot[a]);
    rot[a + 1] = mul(rot[a + 1], axis(X, 1.05));
  }
  return { ...pose, rot };
};

/** The runner's pose this frame, solved: the gait, the fall and sink of one down, and the weapon's hold; and the way the body faces. */
/** A pose with nothing in it, for one wholly laid over: shared, so frozen. */
const BARE: Pose = Object.freeze({ ...rest(), rot: Object.freeze(rest().rot) as Quat[] });

/** How far the xenomorph and its prey rock together (swaying()), still as its teeth go in. */
const rocking = (r: Runner): number => {
  const e = r.maul ?? 0;
  return (
    0.7 *
    kit.xeno.swaying(GLORY_TICKS - e, r.mount!) *
    (1 - kit.xeno.swell(e, BITE[1], BITE[2], 999, 1000))
  );
};

export const stance = (r: Runner) => {
  const { p } = r;
  r.hold = undefined;
  // Down or floored, the weapon stays in the hand as it falls. At the wheel both hands are on the yoke.
  const lying = !!p.down || floored(p) || driving(r);
  // In a glory kill (feast.ts) the arms are the kill's: no weapon is held up.
  const mate = (r.mount ?? 0) > 0 ? r.with : undefined;
  const busy = lying || !!mate || (p.exec === EXEC.VICTIM && !!p.lock) || r.pum !== undefined;
  // All on fours (fours.ts) the gait's pose is wholly laid over: it is not built.
  const fours = !lying && (r.fours?.weight ?? 0) > 0.998;
  let pose = fours
    ? { ...BARE, at: [p.x, p.y, p.z] as Vec3, yaw: p.yaw, rest: RESTS[r.build ?? 0] }
    : r.gait.pose();
  // Lying down, it sinks into the roof for the last half second.
  const sink = p.down ? 0.5 * Math.min(Math.max(1 - p.down / 30, 0), 1) : 0;
  if (p.down) {
    pose = {
      ...pose,
      at: [pose.at[0], pose.at[1] - sink, pose.at[2]],
    };
  }
  if (r.look?.role === ROLE.HUNTER && !busy && !p.wield) {
    // His arms hang loose as he stands, and the one with the disc in its hand carries it low on
    // the move (hunter/motion.ts). His claws' guard has its own life (brandish()), and his
    // harpoon is in both hands (shafted()).
    const hand = handOf(p);
    // The pistol as the disc: low before him standing, trailed on the run, not pumped up to his head.
    const held = (hand === 3 && !p.clip && r.disc >= DISC_DRAW.grab) || (hand === 0 && !!p.sided);
    const ease = r.ease ?? kit.hunter.settle([0, 0], p, Infinity);
    pose = kit.hunter.supple(pose, ease, r.t, r.gait.phase, Math.hypot(p.vx, p.vz), held);
  }
  // Gone limp: the ragdoll's pose, wherever the body has fallen to.
  const rag = p.down ? r.limp?.rag : undefined;
  if (rag) {
    pose = posed(rag, pose.at, pose.yaw, sink);
  }
  if (r.jab > 0.002 && !lying && r.blow != TAIL_BLOW) {
    // A punch: the striking fist out (the blow's), the other back to the hip, the chest behind it.
    // The xenomorph's sting is its tail's (xeno.ts), not an arm's.
    const rot = pose.rot.slice();
    const sd = SIDE[r.blow];
    const blow = r.blow == BLOW.HOOK ? HOOK : r.blow == BLOW.LUNGE ? LUNGE : JAB;
    const [out, back] = [armOf(sd, blow.out), armOf(-sd, JAB.back)];
    const [a, f, ba, bf] =
      sd < 0
        ? [J.ARM_L, J.FOREARM_L, J.ARM_R, J.FOREARM_R]
        : [J.ARM_R, J.FOREARM_R, J.ARM_L, J.FOREARM_L];
    rot[a] = slerp(rot[a], out[0], r.jab);
    rot[f] = slerp(rot[f], out[1], r.jab);
    rot[ba] = slerp(rot[ba], back[0], r.jab);
    rot[bf] = slerp(rot[bf], back[1], r.jab);
    rot[J.CHEST] = mul(axis([0, 1, 0], sd * blow.twist * r.jab), rot[J.CHEST]);
    pose = { ...pose, rot };
  }
  if (r.flinch > 0 && !lying) {
    // Hit by a fist: the head snapped back and the chest after it, springing back.
    const rot = pose.rot.slice();
    const t = 1 - r.flinch;
    const k = t < 0.2 ? t / 0.2 : (1 - t) / 0.8;
    rot[J.HEAD] = mul(rot[J.HEAD], axis([1, 0, 0], FLINCH[1] * k));
    rot[J.CHEST] = mul(rot[J.CHEST], axis([1, 0, 0], FLINCH[2] * k));
    pose = { ...pose, rot };
  }
  if (r.shock && !busy) {
    pose = convulse(pose, r.t, r.shock);
  }
  if (r.look?.role === ROLE.XENO && !lying) {
    // On all fours in a sprint and on a wall, which leaves nothing of the prowl once it is all in.
    if (!fours) {
      pose = prowl(pose, solve(pose), p, r.gait.slid);
    }
    // Its head still down at his a while after the kill (FEAST.FEED), lifted slowly at the end;
    // turned to him all along, whatever the player looks at.
    const fed = ease((r.feed ?? 0) / FEAST.FEED[1]);
    const prey = mate ?? (fed ? r.fedOn : undefined);
    if (prey) {
      pose = kit.xeno.intent(pose, prey, Math.max(r.mount ?? 0, fed));
    }
    // Lifting, it keeps its head low (FEAST.LOW), then lets it come up slowly: not too high at once.
    const [held, slow] = FEAST.LOW;
    if (r.menace || p.lock || mate || fed) {
      const bite = r.feed ? held + (devour(0) - held) * fed : 0;
      pose = menace(pose, p.lock ? devour(GLORY_TICKS - (r.maul ?? GLORY_TICKS - p.lock)) : bite);
    } else if (r.low) {
      // The whole of its menace let go of together, as its head comes up.
      const k = ease(r.low / slow);
      const m = menace(pose, held);
      pose = { ...pose, rot: pose.rot.map((q, j) => slerp(q, m.rot[j], k)) };
    }
    pose = r.fours?.apply(pose) ?? pose;
    // In the water it swims as an eel does (swim/swim.ts), whatever the gait under it.
    pose = r.swim?.apply(pose) ?? pose;
    if (mate) {
      // After the kill it hops back off him on an arc (FEAST.HOP), its head still at his.
      // It pushes off: slow at first.
      const m = p.lock ? r.mount! : 1 - (1 - r.mount!) ** 1.5;
      const hop = p.lock ? 0 : Math.sin(Math.PI * (1 - m));
      pose = kit.xeno.seize(pose, mate, m, p.lock ? rocking(r) : 0, hop, r.size);
    }
    // Standing as it eats; down in a low hunting crouch only at the end, as its head comes up
    // (FEAST.CROUCH, the user 2026-11-17), then back to its prowl slowly.
    pose = kit.xeno.crouch(pose, r.feed ? 1 - fed : ease((r.low ?? 0) / slow));
    if (r.maul !== undefined) {
      const done = p.lock || r.maul >= GLORY_TICKS - 3;
      const w = (done ? 1 : r.mount!) * (1 - (r.fours?.weight ?? 0));
      pose = kit.xeno.maul(pose, r.maul, r.fate ?? 0, w, r.held);
      pose = r.eyed ? kit.xeno.glare(pose, r.eyed, r.maul, r.fate ?? 0, w) : pose;
    }
    // It shakes what it bites, then only chews (glare()).
    pose = kit.xeno.chew(
      pose,
      (p.lock ? kit.xeno.eating(p.lock, r.mount ?? 0) : fed) * kit.xeno.shaking(r.maul ?? 0),
      r.t,
    );
  } else if (mate && !lying) {
    const [e, v] = [r.maul ?? 0, r.fate ?? 0];
    const sway = p.lock ? rocking(r) : 0;
    pose = kit.xeno.clutched(
      pose,
      mate,
      r.mount!,
      e / TICK_HZ + 9 * v,
      r.bust,
      sway,
      kit.xeno.strength(e),
    );
    pose = r.knelt = kit.xeno.throes(pose, e, v, p.lock ? 1 : r.mount!);
  } else if (p.exec === EXEC.VICTIM && p.lock && r.with && !lying) {
    const e = r.doom ?? EXEC.TICKS - p.lock;
    pose = r.knelt = kit.xeno.kneel(
      pose,
      r.with,
      EXEC.TICKS - e,
      kit.xeno.breathing(e),
      r.fate,
      r.fist,
    );
  }
  // The fists' execution's blows, and their follow-through after the kill.
  if (r.pum !== undefined && r.prey && !lying) {
    pose = kit.xeno.pummel(pose, r.pum, r.prey, r.fate);
  }
  // Beheaded on his knee: the same kneel, tipping over, not another fall.
  if (r.slain && p.down && r.knelt) {
    pose = kit.xeno.topple({ ...r.knelt, at: [p.x, p.y - sink, p.z] }, r.slain.t, r.slain.pivot);
  }
  // Down, kneeling or held by the xenomorph, nothing goes through the floor (it still sinks into
  // it at the end).
  const held = !!mate && r.look?.role !== ROLE.XENO;
  if ((p.down && !rag) || (p.exec === EXEC.VICTIM && p.lock) || held) {
    pose = footing(pose, p.y - sink);
  }
  let s = solve(pose);
  if (p.wield && !busy) {
    // The execution's last cut: the blade raised back over the head, held, then down on his neck.
    const up =
      p.exec === EXEC.KILLER && p.lock
        ? kit.xeno.raised(EXEC.TICKS - (r.exe ?? EXEC.TICKS - p.lock), r.prog, SLASH_TOP)
        : -1;
    // His legs go with his blade.
    pose = r.exe === undefined ? pose : kit.xeno.lunge(pose, r.exe, r.fate);
    pose = brandish(
      pose,
      up < 0 ? p : { ...p, cut: CUT.SLASH },
      up < 0 ? r.prog : up,
      r.gait.phase,
      r.t,
      r.parry,
      r.look?.role === ROLE.HUNTER,
    );
    // A saber lock takes the whole body.
    if (r.clinch?.w) {
      const at: Vec3 = [p.x, p.y, p.z];
      pose = wrestle(pose, r.clinch, at, p.yaw, r.look?.role === ROLE.HUNTER);
    }
    // His trunk follows through, the blade with it.
    pose = r.exe === undefined ? pose : kit.xeno.follow(pose, r.exe, r.fate);
    s = solve(pose);
  } else if (
    r.look?.role === ROLE.NINJA &&
    !busy &&
    !p.fists &&
    !p.sided &&
    !p.railed &&
    !p.rifled &&
    p.ammo >= 0
  ) {
    // The ninja's yumi in both hands (ninja/pose.ts), where the bow is drawn too.
    // The charge and the nock eased between snapshots (ninja/eased.ts), the string drawn smoothly.
    const raised = kit.ninja.raise(r.aim, chargeOf(p));
    const { pose: held, hold } = kit.ninja.archer(
      pose,
      s,
      p.yaw,
      p.pitch,
      raised,
      kit.ninja.drawn(chargeOf(p)),
      !!p.mag,
      { t: p.reload ? 1 - reloadOf(p) / NOCK_TICKS : 1, since: r.since },
    );
    pose = held;
    r.hold = hold;
    s = solve(pose);
  } else if (
    ((p.railed && r.look?.role !== ROLE.NINJA) ||
      p.flaked ||
      p.rocketed ||
      (p.rifled && r.look?.role !== ROLE.HUNTER && r.look?.role !== ROLE.NINJA)) &&
    !busy
  ) {
    // The rail gun or the rifle in both hands, at the ready when not firing: the left on its front grip, the
    // elbow down and out. Through a parkour move it is put away, unless its bolt is going out
    // (stowed()): the arms ease off it to the move's, and back onto it after.
    if (p.railed && r.stow > STOWED) {
      return { s, sink, yaw: pose.yaw };
    }
    if (r.stow <= STOWED) {
      const held = carried(pose, s, r);
      pose =
        r.stow > 1 - STOWED
          ? { ...held, rot: held.rot.map((q, j) => slerp(pose.rot[j], q, 1 - r.stow)) }
          : held;
      s = solve(pose);
    }
  } else if (!r.repeating && r.look?.role === ROLE.HUNTER && handOf(p) === 0 && !p.sided && !busy) {
    pose = shafted(pose, r);
    s = solve(pose);
  } else if (
    (r.aim > 0.01 || checking(r) > 0.01) &&
    // A bomb is not aimed as a gun: the hand hangs until it throws.
    !(r.look?.role === ROLE.NINJA && bombIn(p)) &&
    (p.ammo >= 0 || ((p.railed || p.rifled) && r.look?.role === ROLE.NINJA)) &&
    !p.fists &&
    !busy
  ) {
    // The ninja's kusarigama (`railed`) is thrown from one hand, as the gun is held.
    // Seated, the eye the gun is held out from is lower. Standing still, he looks at it now and
    // then (inspected()).
    const k = checking(r);
    pose = lifted(
      pose,
      s,
      k > 0
        ? inspected(p, r.focus, k / (k + r.aim))
        : aimed(p.mode == MODE.RIDE ? { ...p, y: p.y - SEATED } : p, r.focus),
      Math.max(r.aim, k) * (1 - r.stow),
      r.look?.role === ROLE.HUNTER || (r.look?.role === ROLE.NINJA && (p.railed || p.rifled))
        ? 0
        : kindOf(p),
    );
    s = solve(pose);
  }
  if (r.laser > 0.01 && !busy) {
    // The Hunter's wrist laser: his arm out at what he fires at, and nearly so between two shots, so
    // that the first beam leaves from the muzzle too. On a wall or swimming it is out to fire only.
    const out = ease(r.laser) * Math.max(r.aim, stowed(p) ? 0 : kit.hunter.READY);
    pose = kit.hunter.aimRunner(pose, s, r.focus, out);
    s = solve(pose);
  }
  // The ninja's throws take his right arm (ninja/throw.ts), from his eye along his look.
  const th = r.look?.role === ROLE.NINJA && !busy ? kit.ninja.throwOf(p, r.wind) : undefined;
  // His left hand off any grip, loose before his belly, while a weapon to throw is in his right.
  const free = r.look?.role === ROLE.NINJA && !busy;
  const hooked = free && !stowed(p) && hookIn(p);
  const loose =
    r.look?.role === ROLE.NINJA && !busy && !hooked && kit.ninja.thrownOf(p, r.wind) >= 0;
  r.hook = undefined;
  if (hooked || (free && r.reel.take > 0.02)) {
    // The kusarigama takes both his arms, and lets go of them once put away.
    pose = { ...pose, rot: pose.rot.slice() };
    const held = kit.ninja.hookRunner(pose, p, r.wind, r.reel, s.pos[J.HEAD], r.t, r.gait.phase);
    r.hook = hooked ? held : undefined;
    s = solve(pose);
  }
  if (th || loose) {
    // A copy: the gait's pose is kept from call to call, and the slerps would pile up in it.
    pose = { ...pose, rot: pose.rot.slice() };
    if (th && (th.kind == THROWN.BOMB || th.kind == THROWN.SMOKE)) {
      pose = kit.ninja.throwBody(pose, th, kit.ninja.effort(th), Math.hypot(p.vx, p.vy, p.vz));
      s = solve(pose);
    }
    if (bombIn(p)) {
      kit.ninja.weigh(pose, r.t, 1 - (th?.w ?? 0));
    }
    const look = basis(p.yaw, p.pitch);
    const eye = add(s.pos[J.HEAD], look[2].map(v => v * kit.ninja.AHEAD) as Vec3);
    if (th) {
      kit.ninja.throwArm(pose, th, eye, look, 1);
    }
    if (loose) {
      const counter = th ? kit.ninja.counterOf(th.motion, th.since) : 0;
      kit.ninja.freeLeft(
        pose,
        eye,
        basis(p.yaw, 0),
        1,
        counter,
        bombIn(p) ? kit.ninja.balance(th, r.t) : undefined,
      );
    }
    s = solve(pose);
  }
  // In a swap of the gun or the rifle the left hand fetches the new battery from the pouch on the
  // hip and brings it up under the grip (pouch.ts, the user, 2026-11-09).
  const sp = swapOf(p);
  // The flak shotgun's shells come as in the own view (body/weapons.ts): from the pouch, in from
  // the left, the hand flat on them pushing them home, then round the barrels to the fore-end.
  const fl = !!p.flaked;
  const w =
    busy || p.wield || p.railed || sp < 0 || r.look?.role === ROLE.NINJA
      ? 0
      : ease(fl ? span(sp, FLAK_STEPS.drop, FLAK_STEPS.open) : span(sp, 0.12, 0.2)) *
        (fl
          ? 1 - ease(span(sp, FLAK_STEPS.home + 0.04, FLAK_STEPS.shut))
          : 1 - ease(span(sp, BROUGHT - 0.03, BROUGHT)));
  let carry: [Vec3, Vec3[]] | undefined;
  if (w > 0.002 && fl) {
    const q = s.rot[J.HAND_R];
    const [gp, ga] = [grip(s.pos[J.HAND_R], q, 4), axes(q, 4)];
    // The look's frame, as the own view's: x right, y up, -z ahead.
    const [side, top, look] = basis(p.yaw, p.pitch);
    const view = (v: Vec3): Vec3 =>
      [0, 1, 2].map(i => side[i] * v[0] + top[i] * v[1] - look[i] * v[2]) as Vec3;
    const pole = view(FLAK_PUSH.pole);
    const arm = { ...pose, rot: pose.rot.slice() };
    if (sp < FLAK_STEPS.brought) {
      const [foot, ax] = loadFrame(gp, ga, 4, FLAK_STEPS.brought);
      const f = fetched(
        sp,
        pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]),
        [foot, ax],
        s.pos[J.HAND_L],
        FLAK_FETCH,
      );
      if (f.carry) {
        const k = Math.sin(Math.PI * ease(span(sp, FLAK_STEPS.taken, FLAK_STEPS.brought))) ** 0.5;
        const [back, left, down] = FLAK_PUSH.come;
        carry = [
          along(
            along(along(f.carry[0], f.carry[1][2], -back * k), ga[0], -left * k),
            ga[1],
            -down * k,
          ),
          f.carry[1],
        ];
        const push = flakPush(carry[0], view);
        pushWith(arm, push.at, push.f, push.n, pole);
      } else {
        wield(arm, s, J.ARM_L, f.at, f.g, view([-0.5, -1, -0.35]));
      }
    } else {
      const [foot, [ra, su, up]] = loadFrame(gp, ga, 4, Math.max(sp, 0.4));
      const push = flakPush(foot, view);
      const off = ease(span(sp, FLAK_STEPS.home, FLAK_STEPS.home + 0.05));
      const [left, down, back] = FLAK_PUSH.away;
      const at = along(along(along(push.at, ra, -left * off), su, -down * off), up, -back * off);
      pushWith(arm, at, push.f, push.n, pole);
    }
    for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      pose.rot[k] = slerp(pose.rot[k], arm.rot[k], w);
    }
    s = solve(pose);
  } else if (w > 0.002) {
    const q = s.rot[J.HAND_R];
    const f = fetched(
      sp,
      pouchAt(s.pos[J.PELVIS], s.rot[J.PELVIS]),
      loadFrame(grip(s.pos[J.HAND_R], q, kindOf(p)), axes(q, kindOf(p)), kindOf(p), BROUGHT),
      s.pos[J.HAND_L],
    );
    carry = f.carry;
    const [x, u, fw] = basis(p.yaw, 0);
    const arm = { ...pose, rot: pose.rot.slice() };
    wield(
      arm,
      s,
      J.ARM_L,
      f.at,
      f.g,
      [0, 1, 2].map(i => -0.5 * x[i] - u[i] - 0.35 * fw[i]) as Vec3,
    );
    for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      pose.rot[k] = slerp(pose.rot[k], arm.rot[k], w);
    }
    s = solve(pose);
  }
  return { s, sink, yaw: pose.yaw, carry };
};
