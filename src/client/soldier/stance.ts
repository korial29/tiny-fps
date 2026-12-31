import { BLOW, EXEC, GLORY_TICKS } from '../../shared/constants/health';
import type { Drawn } from '../glory/played';
import { TICK_HZ } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { CUT, MODE } from '../../shared/types';
import { BITE, devour, stowed } from '../body/motion';
import { wield } from '../body/wield';
import { along } from '../body/reach';
import { palmed } from '../body/slap';
import { FLAK_PUSH, flakPush, pushWith } from '../body/weapons';
import { wrestle } from '../duel/wrestle';
import { FEAST } from '../xeno/feast/constants';
import { footing } from '../ragdoll/footing';
import { posed } from '../ragdoll/create';
import { HOOK, JAB, LUNGE, SIDE, TAIL_BLOW, armOf } from '../gait/fists';
import { manning } from './gunner';
import { shafted } from './harpoon';
import {
  BROUGHT,
  CELL_STEPS,
  PISTOL_STEPS,
  axes,
  grip,
  handOf,
  loadFrame,
  span,
  palming,
  stepsOf,
  swapOf,
} from '../gun/reload';
import { cavesKit } from '../caves/kit';
import { poled } from '../guards/attack';
import { FLAK_FETCH, FLAK_STEPS } from '../gun/flak';
import { aimed } from '../gun/held';
import { kindOf } from '../gun/kinds';
import { SLASH_TOP } from '../katana/keys';
import { NOCK_TICKS } from '../../shared/ninja/constants';
import { chargeOf, reloadOf } from '../ninja/eased';
import { bombIn, THROWN, hookIn } from '../ninja/wind';
import { add, basis, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { fetched, handling, pouchAt, seatAt } from './pouch';
import { FED, HANDLED, OWN_PASSES } from './data/pouch';
import { JOINT as J, RESTS, axis, mul, rest, skeletonOf, slerp, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { lifted } from './animate';
import { recoil } from './halt';
import { convulse } from '../tesla/convulse';
import { brandish, carried, ease } from './carry';
import { borne as bearing, mixed } from '../gladius/motion/pose';
import { balanceOf, unleaned } from '../gait/stagger';
import { relean } from './relean';
import { checking, inspected, raising } from './check';
import { braceElbow, braced, braces, leanIn, loosen, support, supportOf } from './brace';
import { BRACE_POLE_SHARE } from './data/brace';
import { driving } from './grasp';
import { far } from './common';
import { SEATED } from './runner';
import type { Runner } from './types';
import { DISC_DRAW } from '../hunter/data/disc';
import { kit } from '../classes/kit';
import { glory } from '../glory/kit';
import { crawled } from '../survival/crawler/kin';
import { brood } from '../survival/kit';
import { menace, prowl, stood } from './prowl';
import { ARMS, letGo } from './letgo';
import { readied } from '../ready/blade';
import { coil } from '../ready/coil';
import { tightness } from '../ready/gun';
import { throned } from '../dictator/state';
import { laughing } from '../dictator/laugh';
import { acting, lowered } from '../dictator/acts';
import { RISE } from '../dictator/acts/data';
import { flinched } from './flinched';
import { jarlKit } from '../jarl/kit';

/**
 * Appends a runner at level of detail `lod` (see body(): 0 far, 1 near, 3 close; its weapon is near
 * when the runner is close): the jacket in `color` (r, g, b), dark
 * trousers, skin, hair in his own colour (hairOf()) and light shoes, posed by its gait. A dash trails a few glowing streaks.
 */
/** Over this the weapon is all put away (Runner.stow), under one less it is all in hand. */
const STOWED = 0.99;

/** The runner's pose this frame, solved: the gait, the fall and sink of one down, and the weapon's hold; and the way the body faces. */
/** A pose with nothing in it, for one wholly laid over: shared, so frozen. */
const BARE: Pose = Object.freeze({ ...rest(), rot: Object.freeze(rest().rot) as Quat[] });

/** How far the xeno and its prey rock together (swaying()), still as its teeth go in. */
const rocking = (r: Runner): number => {
  const e = r.maul ?? 0;
  return (
    0.7 *
    kit.xeno.swaying(GLORY_TICKS - e, r.mount!) *
    (1 - kit.xeno.swell(e, BITE[1], BITE[2], 999, 1000))
  );
};

/** The Jarl's (jarl/acts/): his whole body is his own, on his own bones, whatever he is at. */
const giant = (r: Runner, g: NonNullable<Runner['giant']>): ReturnType<typeof stance> => {
  const { p } = r;
  // Dead, he lies where he fell: the boss does not sink away as one who comes back does.
  const sink = 0;
  let pose = jarlKit.pose!(g, [p.x, p.y, p.z], p.yaw, BARE);
  if (p.down) {
    pose = kit.xeno.topple(pose, g.m.t);
  } else {
    pose = r.flinch > 0 ? flinched(pose, r) : pose;
    pose = r.smote ? recoil(pose, r.smote) : pose;
  }
  const s = solve(pose);
  jarlKit.holds!(g, s, p.yaw);
  return { s, sink, yaw: pose.yaw, carry: undefined };
};

export const stance = (
  r: Runner,
): { s: ReturnType<typeof solve>; sink: number; yaw: number; carry?: [Vec3, Vec3[]] } => {
  const { p } = r;
  r.hold = undefined;
  if (r.giant && jarlKit.pose && !r.pin) {
    return giant(r, r.giant);
  }
  // Down or floored, the weapon stays in the hand as it falls. At the wheel both hands are on the yoke.
  const lying = !!p.down || r.gait.fallen || driving(r);
  // In a glory kill (feast.ts) the arms are the kill's: no weapon is held up.
  const mate = (r.mount ?? 0) > 0 ? r.with : undefined;
  // A crawler on his face from the latch's first tick, before a xeno's leap would be on him.
  const crawler = !lying && crawled(p) && r.maul !== undefined;
  // The Dictator beaten down or up again (dictator/acts/): the whole body is the act's.
  const deed = lying ? undefined : r.deed;
  const played = !!deed?.on;
  const busy =
    lying ||
    !!mate ||
    played ||
    crawler ||
    (p.exec === EXEC.VICTIM && !!p.lock) ||
    r.pum !== undefined ||
    (!!r.glory && r.glory.out <= 0);
  // All on fours (fours.ts) the gait's pose is wholly laid over: it is not built.
  const fours = !lying && (r.fours?.weight ?? 0) > 0.998;
  let pose = fours
    ? {
        ...BARE,
        at: [p.x, p.y, p.z] as Vec3,
        yaw: p.yaw,
        rest: RESTS[skeletonOf(r.build ?? 0, r.look?.role === ROLE.XENO)],
      }
    : r.gait.pose();
  // Lying down, it sinks into the roof for the last half second.
  const sink = p.down ? 0.5 * Math.min(Math.max(1 - p.down / 30, 0), 1) : 0;
  if (p.down) {
    pose = {
      ...pose,
      at: [pose.at[0], pose.at[1] - sink, pose.at[2]],
    };
  }
  // At a bunker's gun both his hands are on its grips (gait/reach.ts), as the pose goes onto it.
  const off = 1 - r.gait.mount;
  if (r.look?.role === ROLE.HUNTER && !busy && !p.wield && off > 0.002) {
    // His arms hang loose as he stands, and the one with the disc in its hand carries it low on
    // the move (hunter/motion.ts). His claws' guard has its own life (brandish()), and his
    // harpoon is in both hands (shafted()).
    const hand = handOf(p);
    // The pistol as the disc: low before him standing, trailed on the run, not pumped up to his head.
    const held = (hand === 3 && !p.clip && r.disc >= DISC_DRAW.grab) || (hand === 0 && !!p.sided);
    const [still, own] = r.ease ?? kit.hunter.settle([0, 0], p, Infinity);
    // Standing ready, his empty arms are the stance's, off his sides (ready/), not at ease.
    const ease: [number, number] = [still * (held ? 1 : 1 - tightness(r)) * off, own * off];
    pose = kit.hunter.supple(pose, ease, r.t, r.gait.phase, Math.hypot(p.vx, p.vz), held);
  }
  if (r.look?.role === ROLE.HUNTER && !busy && off < 0.998) {
    pose = manning(pose, 1 - off);
  }
  // Gone limp: the ragdoll's pose, wherever the body has fallen to.
  const rag = p.down ? r.limp?.rag : undefined;
  if (rag) {
    pose = posed(rag, pose.at, pose.yaw, sink);
  }
  if (r.jab > 0.002 && !lying && r.blow != TAIL_BLOW && !r.swipe) {
    // A punch: the striking fist out (the blow's), the other back to the hip, the chest behind it.
    // The xeno's sting is its tail's (xeno.ts), not an arm's; its claws swipe (Runner.swipe).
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
    pose = flinched(pose, r);
  }
  if (r.smote && !lying) {
    pose = recoil(pose, r.smote);
  }
  if (r.shock && !busy) {
    pose = convulse(pose, r.t, r.shock);
  }
  if (r.look?.role === ROLE.XENO && !lying) {
    // On all fours in a sprint and on a wall, which leaves nothing of the prowl once it is all in.
    if (!fours) {
      pose = coil(prowl(pose, solve(pose), p, r.t, stood(r), r.gait.slid, tightness(r)), r);
    }
    // A swipe of its claws: a feral slash over the prowl, not a punch (xeno/swipe/swipe.ts).
    if (r.swipe) {
      pose = kit.xeno.swiped(pose, r.swipe);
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
    // Its dome's rear kept off its back whatever the pose (the coordinator, 2026-12-08), more so
    // in the feast, bent over its prey.
    // Under a ceiling its head is tipped right back, to its prey under it.
    pose = kit.xeno.nape(
      pose,
      r.fours?.hang?.share ? r.fours.hang.nape : Math.max(r.mount ?? 0, fed),
    );
  } else if (crawler) {
    // A crawler on his face: he fights it off and goes down (survival/crawler/struggle.ts).
    const hold = r.look?.role === ROLE.HUNTER ? brood.HUNTER_HOLD : undefined;
    pose = r.knelt = brood.struggle?.(pose, r.maul ?? 0, r.fate ?? 0, hold) ?? pose;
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
  } else if (p.exec === EXEC.VICTIM && p.lock && r.with && !lying && !played && !r.glory) {
    const e = r.doom ?? EXEC.TICKS - p.lock;
    pose = r.knelt = kit.xeno.kneel(pose, r.with, EXEC.TICKS - e, kit.xeno.breathing(e), r.fate);
  }
  // The fists' execution's blows, and their follow-through after the kill.
  if (r.pum !== undefined && r.prey && !lying) {
    pose = kit.xeno.pummel(pose, r.pum, r.prey, r.fate);
  }
  // Beheaded on his knee: the same kneel, tipping over, not another fall.
  if (r.slain && p.down && r.knelt && !r.glory) {
    pose = kit.xeno.topple({ ...r.knelt, at: [p.x, p.y - sink, p.z] }, r.slain.t, r.slain.pivot);
  }
  // A zombie getting up from the body it took, as that body was last drawn lying (survival/rise/).
  if (r.rise !== undefined && !lying) {
    pose = brood.riseFrom?.(r.corpse, pose, r.rise, (p.id * 0.382) % 1) ?? pose;
  }
  // The Dictator on his throne (phase 1): seated, laughing at the fighters (dictator/laugh.ts).
  if (!busy && throned(p.id)) {
    pose = laughing(pose, r.t);
  }
  // Down, kneeling or held by the xeno, nothing goes through the floor (it still sinks into
  // it at the end).
  const held = (!!mate || crawler) && r.look?.role !== ROLE.XENO;
  // The fists' glory kill stands on its own numbers (glory/).
  const told = r.glory && r.glory.cut === undefined;
  if (!told && ((p.down && !rag) || (p.exec === EXEC.VICTIM && p.lock) || held)) {
    pose = footing(pose, p.y - sink);
  }
  // The Hunter's harpoon, in the gun's place, keeps the rifle's moments; the pistol's battery is
  // fed up into its grip, the hand on it until it is home (feeding()).
  const harpoon = r.look?.role === ROLE.HUNTER && !p.sided;
  const sp = swapOf(p, harpoon || r.look?.role === ROLE.NINJA);
  const steps = harpoon ? CELL_STEPS : stepsOf(kindOf(p));
  const feeds = steps !== CELL_STEPS;
  const raised = steps === PISTOL_STEPS && r.look?.role !== ROLE.NINJA ? raising(sp) : 0;
  r.laid = p.down ? pose : undefined;
  r.stood = p.down ? r.stood : pose;
  let s = solve(pose);
  if (poled(p) && !busy) {
    pose = cavesKit.guard?.borne(pose, r) ?? pose;
    s = solve(pose);
  } else if (p.wield && !busy) {
    // The gait's pose, whose arms a bump's stagger flings out (below).
    const guarded = pose;
    // The execution's last cut: the blade raised back over the head, held, then down on his neck.
    const up =
      p.exec === EXEC.KILLER && p.lock
        ? kit.xeno.raised(EXEC.TICKS - (r.exe ?? EXEC.TICKS - p.lock), r.prog, SLASH_TOP)
        : -1;
    // His legs go with his blade.
    pose = r.exe === undefined ? pose : kit.xeno.lunge(pose, r.exe, r.fate);
    // The marine's sabre has its own (gladius/), but through an execution, set on the katana's hold.
    const lent = r.bout ? ease(r.bout.lent) : 1;
    const borne = r.bout && lent < 1 ? bearing(pose, r.bout, p.yaw, p.pitch) : undefined;
    const held =
      lent > 0 &&
      brandish(
        pose,
        up < 0
          ? r.stooped && r.exe !== undefined
            ? lowered(p, r.exe)
            : p
          : { ...p, cut: CUT.SLASH },
        up < 0 ? r.prog : up,
        r.gait.phase,
        r.t,
        r.parry,
        r.look?.role === ROLE.HUNTER,
        up < 0 ? readied(r, r.look?.role === ROLE.HUNTER) : undefined,
        r.flow,
        r.look?.role === ROLE.HUNTER ? undefined : r.ward,
      );
    pose = held && borne ? mixed(borne, held, lent) : (borne ?? (held || pose));
    // A saber lock takes the whole body.
    if (r.clinch?.w) {
      const at: Vec3 = [p.x, p.y, p.z];
      pose = wrestle(pose, r.clinch, at, p.yaw, r.look?.role === ROLE.HUNTER);
    }
    // His trunk follows through, the blade with it.
    pose = r.exe === undefined ? pose : kit.xeno.follow(pose, r.exe, r.fate);
    // Staggering from a bump, both arms fly out for balance as the gait has them (gait/stagger.ts),
    // the blade going with the right hand, out of its guard.
    const flung = Math.min(1, balanceOf(r.gait.stagger));
    if (flung > 0 && !r.clinch?.w && r.exe === undefined) {
      const rot = pose.rot.map((q, j) => (ARMS.includes(j) ? slerp(q, guarded.rot[j], flung) : q));
      pose = { ...pose, rot };
    }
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
    // Staggering from a bump, the bow is held on the upright trunk and goes over with its lean
    // (gait/stagger.ts, relean.ts).
    const un = unleaned(r.gait.stagger, pose);
    const laid = kit.ninja.archer(
      un ?? pose,
      un ? solve(un) : s,
      p.yaw,
      p.pitch,
      raised,
      kit.ninja.drawn(chargeOf(p)),
      !!p.mag,
      { t: p.reload ? 1 - reloadOf(p) / NOCK_TICKS : 1, since: r.since },
    );
    const { pose: held, hold } = un ? relean(laid.pose, un, pose, laid.hold) : laid;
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
      const from = pose;
      pose =
        r.stow > 1 - STOWED
          ? { ...held, rot: held.rot.map((q, j) => slerp(pose.rot[j], q, 1 - r.stow)) }
          : held;
      // Staggering from a bump, the left hand lets go of the grip and flies out for balance with
      // the gait's arm (gait/stagger.ts), the gun lowered in the right.
      const free = Math.min(1, balanceOf(r.gait.stagger));
      if (free > 0) {
        pose = { ...pose, rot: pose.rot.map((q, j) => letGo(q, j, from.rot[j], free)) };
      }
      s = solve(pose);
    }
  } else if (!r.repeating && r.look?.role === ROLE.HUNTER && handOf(p) === 0 && !p.sided && !busy) {
    pose = shafted(pose, r);
    s = solve(pose);
  } else if (
    (r.aim > 0.01 || checking(r) > 0.01 || raised > 0.01) &&
    // A bomb is not aimed as a gun: the hand hangs until it throws.
    !(r.look?.role === ROLE.NINJA && bombIn(p)) &&
    (p.ammo >= 0 || ((p.railed || p.rifled) && r.look?.role === ROLE.NINJA)) &&
    !p.fists &&
    !busy
  ) {
    // The ninja's kusarigama (`railed`) is thrown from one hand, as the gun is held.
    // Seated, the eye the gun is held out from is lower. Standing still, he looks at it now and
    // then (inspected()); reloading, he has it up there for his left hand (raising()).
    const k = checking(r);
    const look = Math.max(k && k / (k + r.aim), raised && raised / Math.max(raised, r.aim));
    // The marine's pistol in both hands, leant into it (brace.ts, the user, 2026-12-21).
    // The Hunter's own pistol out in his one hand the same way, his left hand free.
    const two = kindOf(p) === 0 && braces(p, r.look?.role);
    const out = two || (r.look?.role === ROLE.HUNTER && !!p.sided);
    const on = (1 - look) * (1 - r.stow);
    pose = out ? leanIn(pose, p, r, r.aim * on) : pose;
    s = out ? solve(pose) : s;
    const eyed = p.mode == MODE.RIDE ? { ...p, y: p.y - SEATED } : p;
    const at = out ? braced(eyed, r, r.focus, s) : aimed(eyed, r.focus);
    pose = lifted(
      pose,
      s,
      look > 0 ? inspected(p, r.focus, look, out && r.aim > 0.01 ? at : undefined) : at,
      Math.max(r.aim, k, raised) * (1 - r.stow),
      r.look?.role === ROLE.HUNTER || (r.look?.role === ROLE.NINJA && (p.railed || p.rifled))
        ? 0
        : kindOf(p),
      raised > 0,
      out && r.aim * on > 0.002 ? [braceElbow(p), BRACE_POLE_SHARE * r.aim * on] : undefined,
    );
    s = solve(pose);
    if (out) {
      pose = two ? support(pose, s, p, supportOf(r.aim) * on) : loosen(pose, p, r, r.aim * on);
      s = solve(pose);
    }
  }
  if (r.bout && !p.wield && !busy) {
    // The sabre on its way to his belt, over the weapon that takes its place.
    pose = bearing(pose, r.bout, p.yaw, p.pitch);
    s = solve(pose);
  }
  r.fired = undefined;
  // The pose the arm stretches out from is the fold, the frame it does it in the body's own.
  const bare = s;
  if (r.lift?.ready && !busy) {
    // The Hunter's wrist laser in hand: his forearm folded before his ribs until he fires.
    const own = 1 - r.stow;
    const w = kit.hunter.foldOf(r.lift).map(v => v * own) as Vec3;
    pose = kit.hunter.foldRunner(pose, s, p.yaw, w, {
      phase: r.gait.phase,
      amp: Math.min(1, Math.hypot(p.vx, p.vz) / 7),
      clock: r.t,
      seed: p.id,
    });
    s = solve(pose);
  }
  if (r.repeating && !busy && r.lift?.w.some(w => w < 1)) {
    // The Hunter's wrist laser: his arm out at what he fires at as he does, else at rest. His first shot
    // leaves from the raised arm's muzzle, the arm on its way there (its frame reads the last one's).
    const up = solve(kit.hunter.aimRunner(pose, bare, r.lift.w[0] ? r.focus : far(p), [1, 1, 1]));
    r.fired = [up.pos, up.rot];
  }
  if (r.lift?.w.some(w => Math.abs(w) > 0.002) && !busy) {
    // On a wall or swimming, where he cannot fire, the arm is the move's.
    const own = 1 - r.stow;
    pose = kit.hunter.aimRunner(pose, bare, r.focus, r.lift.w.map(w => w * own) as Vec3);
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
  // The flak shotgun's shells come as in the own view (body/weapons.ts): from the pouch, in from
  // the left, the hand flat on them pushing them home, then round the barrels to the fore-end.
  const fl = !!p.flaked;
  const w =
    busy || p.wield || p.railed || sp < 0 || r.look?.role === ROLE.NINJA
      ? 0
      : HANDLED[kindOf(p)] && feeds
        ? ease(span(sp, HANDLED[kindOf(p)][0][0], HANDLED[kindOf(p)][0][1])) *
          (1 - ease(span(sp, HANDLED[kindOf(p)][1][0], HANDLED[kindOf(p)][1][1])))
        : ease(fl ? span(sp, FLAK_STEPS.drop, FLAK_STEPS.open) : span(sp, 0.12, 0.2)) *
          (fl
            ? 1 - ease(span(sp, FLAK_STEPS.home + 0.04, FLAK_STEPS.shut))
            : 1 -
              ease(
                feeds
                  ? span(sp, steps.home + FED.gone[0], steps.home + FED.gone[1])
                  : span(sp, BROUGHT - 0.03, BROUGHT),
              ));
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
    // The Hunter's pistol is in his own hand, his pouch on his own hip: his longer bones under the
    // runner's turns (hunterPose()), so the left hand is sent to where his own gets there.
    const own =
      r.look?.role === ROLE.HUNTER
        ? (z: typeof s) => kit.hunter.hunterPose(z.pos, z.rot, pose.at, pose.yaw)
        : undefined;
    const pos = own?.(s) ?? s.pos;
    /** The pose `to` makes of a target, its own left hand on it. */
    const sent = (at: Vec3, to: (at: Vec3) => typeof pose) => {
      let got = to(at);
      for (let k = 0; own && k < OWN_PASSES; k++) {
        const z = solve(got);
        got = to(sub(at, sub(own(z)[J.HAND_L], z.pos[J.HAND_L])));
      }
      return got;
    };
    const seat = loadFrame(
      grip(pos[J.HAND_R], q, kindOf(p)),
      axes(q, kindOf(p)),
      kindOf(p),
      feeds ? seatAt(sp, steps) : BROUGHT,
      1,
      0,
      0,
      steps,
    );
    const hip = pouchAt(pos[J.PELVIS], s.rot[J.PELVIS]);
    const f = feeds
      ? handling(sp, hip, seat, pos[J.HAND_L], steps)
      : fetched(sp, hip, seat, pos[J.HAND_L]);
    carry = f.carry;
    const [x, u, fw] = basis(p.yaw, 0);
    const pole = [0, 1, 2].map(i => -0.5 * x[i] - u[i] - 0.35 * fw[i]) as Vec3;
    const arm = sent(f.at, at => {
      const to = { ...pose, rot: pose.rot.slice() };
      wield(to, s, J.ARM_L, at, f.g, pole);
      return to;
    });
    const [tap, flat] = feeds ? palming(sp, kindOf(p)) : [0, 0];
    // The Hunter's from the arm that fed it: his shoulder's plate would stretch over the turn.
    const [from, z] = own && flat > 0 ? [arm, solve(arm)] : [pose, s];
    const slap =
      flat > 0
        ? sent(seat[0], at => palmed(from, z, at, seat[1][2], axes(q, kindOf(p))[0], tap, pole, 1))
        : arm;
    for (const k of [J.ARM_L - 1, J.ARM_L, J.FOREARM_L, J.HAND_L]) {
      pose.rot[k] = slerp(pose.rot[k], slerp(arm.rot[k], slap.rot[k], flat), w);
    }
    s = solve(pose);
  }
  if (deed) {
    pose = acting(pose, deed, p, { killer: r.with, doom: r.doom, fist: r.fist });
    if (played) {
      // Not as he lies thrown down: the blow is that fall, and the floor is in the way.
      const free = !deed.felled || deed.t > RISE.floored[2];
      pose = r.flinch > 0 && free ? flinched(pose, r) : pose;
      pose = r.smote && free ? recoil(pose, r.smote) : pose;
      // Killed on his knees, he tips over from there (topple()).
      r.knelt = pose;
    }
    s = solve(pose);
  }
  if (r.hung && jarlKit.held) {
    // In the Jarl's fist (jarl/acts/held.ts), or thrown out of it.
    const { by, w } = r.hung;
    const own =
      r.look?.role === ROLE.HUNTER
        ? (z: typeof s, q: Pose) => kit.hunter.hunterPose(z.pos, z.rot, q.at, q.yaw)
        : undefined;
    pose = jarlKit.swung!(pose, jarlKit.held(pose, by, { own, seed: (p.id * 0.382) % 1 }), w);
    s = solve(pose);
  }
  const bones: Drawn | undefined =
    (r.glory || r.pin) && r.look?.role === ROLE.HUNTER
      ? (z, q) => kit.hunter.hunterPose(z.pos, z.rot, [p.x, p.y, p.z], q.yaw)
      : undefined;
  if (r.glory && !r.pin && !rag) {
    // The fists' glory kill, whichever of the two he is (glory/).
    pose = glory.seen?.(pose, r.glory, bones) ?? pose;
    r.laid = p.down ? pose : undefined;
    s = solve(pose);
  }
  if (r.pin) {
    pose = r.pin((r.glory && glory.before?.(pose, r.glory)) ?? pose, bones, r.helm);
    s = solve(pose);
  }
  r.drawn = pose;
  return { s, sink, yaw: pose.yaw, carry };
};
