import { pushOf } from '../gait/push';
import { PUSH_CURL } from '../clip/kick';
import { strike } from '../../shared/blade';
import { EXEC, GLORY_TICKS } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import { KITS, ROLE } from '../../shared/kit';
import { CUT } from '../../shared/types';
import type { Choice, PlayerState, Rover } from '../../shared/types';
import type { World } from '../../shared/world';
import type { Tracer } from '../beams';
import { reach } from '../body/reach';
import { poleWithin } from '../body/wrist';
import { dist, inv } from '../body/constants';
import { cavesKit } from '../caves/kit';
import { attackOn, poled } from '../guards/attack';
import { hinged, rotate } from '../body/wield';
import { stowed } from '../body/motion';
import { RATES } from '../body/data/motion';
import { dashing, felled } from '../face/expression';
import { EXECUTE, FEAST, PUMMEL } from '../xeno/feast/constants';
import { bare, blowOf, blowing, thrown } from '../gait/fists';
import { frame } from '../gait/maths';
import { deckOf, onDeck, underfoot } from '../gait/deck';
import { focus } from '../gun/held';
import { ease, handOf, palming, span, swapOf } from '../gun/reload';
import { holdOf, kindOf, tiltOf } from '../gun/kinds';
import { flowing, progress } from '../katana/progress';
import { boutOf, bouting, gripped, handsOf } from '../gladius/bearer';
import { smooth } from '../duel/clinch';
import { wardOn } from '../katana/ward/state';
import { oneArmed } from '../ragdoll/arm';
import { ground, track } from '../ragdoll/limbs';
import { FLAT_OPEN } from '../body/data/left-hand';
import { add, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { breaking } from '../duel/clinch';
import { locking } from '../duel/near';
import { JOINT as J, RESTS, axis, mul, rest, skeletonOf, slerp, solve, turn } from '../rig';
import type { Pose } from '../rig';
import { DASH_RATE, far } from './common';
import { CLOSE, fried, grasp } from './grasp';
import { clamp } from '../../shared/maths/clamp';
import { BLADE_EXTEND } from '../katana/wrist';
import { AIMING, GRIN, HURT, MAD, createRunner, floorOf, same, seatOf, watched } from './runner';
import { limp } from '../ragdoll/limp';
import { POOL_GROW, SPLASH_AT, SPLASH_DROPS, SPLASH_SPEED } from '../survival/acid';
import { isSurvival } from '../survival/look';
import { FADE } from '../tesla/constants';
import { bombIn } from '../ninja/wind';
import type { Runner } from './types';
import { letFall } from './loose';
import {
  FLINCH,
  FLINCH_UP,
  HUNG,
  JOLT_TURN,
  HIP_POLE,
  WRIST_BACK,
  thrownBack,
} from './data/animate';
import { DISC_DRAW } from '../hunter/data/disc';
import { crawled, kindOf as kinOf } from '../survival/crawler/kin';
import { disarmed, emptied } from './disarm';
import { brood } from '../survival/kit';
import { kit } from '../classes/kit';
import { glory } from '../glory/kit';
import { isDictator, throned } from '../dictator/state';
import { fistsOf } from '../dictator/acts';
import { deedOn, kneels } from '../dictator/acts/deed';
import { SUNK } from '../dictator/acts/data';
import { working } from '../ready/coil';
import { guarding, lowering, tightness } from '../ready/gun';
import { stanceOf } from '../ready/stance';
import { curlsOf } from '../dictator/laugh';
import { ACT } from '../../shared/boss/data';
import { jarlKit } from '../jarl/kit';
import { holderOf, jarlOf, toldOf } from '../jarl/state';
import { dreadKit } from '../dread/kit';
import { dreadOf, toldOf as machineTold } from '../dread/state';
import { kazeKit } from '../kaze/kit';
import { kazeOf, toldOf as goddessTold } from '../kaze/state';
import { haltOn, smite } from './halt';
export { FLINCH } from './data/animate';

/** The Jarl's fight on his runner `r`, `dt` seconds on (jarl/acts/): nothing for anyone else. */
const giant = (r: Runner, p: PlayerState, dt: number): void => {
  if (r.giant || jarlOf(p.id)) {
    r.giant =
      jarlOf(p.id) && toldOf()
        ? jarlKit.on?.(r.giant, p, dt, { doom: r.doom, fist: r.fist, killer: r.with }, r.s)
        : undefined;
  }
};

/** The Dreadnought's fight on its runner `r`, `dt` seconds on (dread/acts/): nothing for anyone else. */
const machine = (r: Runner, p: PlayerState, dt: number): void => {
  if (r.machine || dreadOf(p.id)) {
    r.machine =
      dreadOf(p.id) && machineTold()
        ? dreadKit.on?.(r.machine, p, dt, { doom: r.doom, killer: r.with })
        : undefined;
  }
};

/** Kazehime's fight on her runner `r`, `dt` seconds on (kaze/acts/): nothing for anyone else. */
const goddess = (r: Runner, p: PlayerState, dt: number): void => {
  if (r.goddess || kazeOf(p.id)) {
    r.goddess = kazeOf(p.id) && goddessTold() ? kazeKit.on?.(r.goddess, p, dt, r.doom) : undefined;
  }
};

/** How much the Jarl's fist has of `r`, `dt` seconds on. */
const hanging = (r: Runner, p: PlayerState, dt: number): void => {
  const by = p.down ? undefined : holderOf(p.id);
  if (by) {
    r.hung = { by, w: Math.min(1, (r.hung?.w ?? 0) + dt / HUNG[0]) };
  } else if (r.hung) {
    const w = r.hung.w - dt / HUNG[1];
    r.hung = w > 0 && !p.down ? { by: r.hung.by, w } : undefined;
  }
};

export const animate = (
  book: Map<number, Runner>,
  others: PlayerState[],
  dt: number,
  world?: World,
  tracer?: Pick<Tracer, 'shock' | 'spit'> &
    Partial<Pick<Tracer, 'gore' | 'chain' | 'pulled' | 'shocked' | 'held' | 'jolted' | 'smitten'>>,
  rovers?: Rover[],
  builds?: ReadonlyMap<number, number>,
  looks?: ReadonlyMap<number, Choice>,
  /** The own player when the view is from his eyes: he is not one of the `others`. */
  own?: PlayerState,
) => {
  for (const id of book.keys()) {
    if (!others.some(p => p.id == id)) {
      book.delete(id);
    }
  }
  for (const shown of others) {
    // The Hunter's shoulder cannon leaves his hands free: his arms move as with no weapon.
    const seen = book.get(shown.id);
    // A survival crawler's kill puts the weapon away: nothing in hand until he is back (disarm.ts).
    const empty = emptied(shown, seen?.empty);
    // A running landing barge carries him: he stands on its deck, and moves against it (deck.ts).
    const deck = deckOf(world, shown);
    const aboard = onDeck(shown, deck);
    const free = empty
      ? disarmed(aboard)
      : looks?.get(shown.id)?.role === ROLE.HUNTER
        ? kit.hunter.handsFree(aboard)
        : aboard;
    // In a saber lock he is drawn closed in on his foe.
    const p = seen ? locking(seen, free, others, own, dt, looks) : free;
    if (seen) {
      const w = watched(p, others, seen.watching);
      // Once the blow of an execution is in, its killer looks at his victim's head as drawn, bowed,
      // and the victim, doubled over, at no one.
      const struck = p.exec && p.lock && EXEC.TICKS - p.lock >= EXECUTE.KNEEL[0];
      const head = p.exec === EXEC.KILLER ? book.get(p.foe ?? -1)?.s?.pos[J.HEAD] : undefined;
      // The xeno's on its prey (feast/glare.ts), at no one else.
      const eating = seen.eyed && kit.xeno.glaring(seen.maul ?? 0);
      // On his knees, or in his fury, the Dictator's head is his act's (dictator/acts/).
      const played = seen.deed?.on || (seen.giant && seen.giant.scene !== ACT.FIGHT);
      // A guard's stay on the one he aims at, never on his own men (guards/move.ts).
      seen.watch = struck ? head : eating || played || poled(p) ? undefined : w?.at;
      seen.watching = w?.id;
    }
    const build = builds?.get(p.id) ?? 0;
    const look = looks?.get(p.id);
    // A roster that says another body or look than the one drawn (it came after him): a new runner.
    const old = book.get(p.id);
    const r = old?.build == build && same(old.look, look) ? old : undefined;
    // A promotion changes his armour, not the runner (same() leaves the rank out).
    if (r && look) {
      r.look = look;
    }
    const seat = seatOf(p, rovers);
    if (r) {
      r.seat = seat;
      const floor = world && floorOf(underfoot(world), p.y);
      r.gait.stance = r.plain ? undefined : stanceOf(p.id, look);
      r.gait.deck = deck;
      // Not kept through a shot of the weapon that takes its place.
      r.bout = !p.wield && p.shots !== r.p.shots ? undefined : boutOf(r.bout, p, look?.role);
      // With the sabre his gait and his ready stance have his hands empty: it is laid over them (stance.ts).
      const hands = handsOf(r.bout, p);
      r.gait.update(hands, dt, floor, seat, world);
      r.fours?.update(p, dt, floor, r.fours?.hang && world && cavesKit.rockOver?.(world, p));
      r.swim?.update(p, dt);
      if (r.swipe) {
        kit.xeno.swipeOn(r.swipe, p, dt);
      }
      brood.rouse?.(r, p, dt, book);
      r.dash += (+dashing(p) - r.dash) * (1 - Math.exp(-dt * DASH_RATE));
      r.since = p.shots == r.p.shots && !p.zapping ? r.since + dt : 0;
      if (look?.role === ROLE.NINJA) {
        kit.ninja.windOn(r.wind, p, dt);
        kit.ninja.reelOn(r.reel, tracer?.chain?.(p.id), dt, p);
      }
      // A shot raises the gun at once, so that it points at the shot when the beam is drawn.
      // Bumped, he cannot fire (shared/gun.ts): the gun comes down whatever the last shot.
      const aiming = r.since < AIMING && !(p.bump && p.stun > 0);
      r.aim = r.since == 0 ? 1 : r.aim + (+aiming - r.aim) * (1 - Math.exp(-dt * 12));
      // His hands leave the ready stance to aim, fire or reload.
      const idle = !hands.swing && !hands.charge && (r.prog < 0 || hands !== p);
      const calm = !aiming && !p.reload && idle && r.parry > 0.4;
      r.guard = guarding(r.guard, calm ? lowering(hands) : 0, dt);
      // The wrist laser's arm stays on what he looks at till it is down.
      r.focus = r.since < AIMING || r.lift?.w[0] ? (world ? focus(p, world)[0] : far(p)) : r.focus;
      r.pole = attackOn(r.pole, p, dt);
      cavesKit.guard?.bear(r, p, dt, world);
      const cut = p.halberd ? -1 : progress(r.prog, p, dt);
      r.prog = Math.max(cut, r.clinch ? breaking(r.clinch) : -1);
      flowing(r.flow, p, r.prog);
      wardOn(r.ward, p, r.prog, dt);
      r.parry += dt;
      r.pulled = tracer?.pulled?.(p.id) ? 0 : (r.pulled ?? Infinity) + dt;
      r.cannon = kit.hunter.unfold(r.cannon, !!shown.railed && !empty && !p.down, dt);
      r.repeating = look?.role === ROLE.HUNTER && !!shown.flaked && !empty;
      r.laser = kit.hunter.raise(r.laser, r.repeating && !p.down, dt);
      if (look?.role === ROLE.HUNTER) {
        // The wrist blades slide into the bracer as the laser is chosen and out as it is not (the
        // user, 2026-12-30), and stay as they are on a dead man.
        const [was, step] = [r.sheath ?? 0, p.down ? 0 : dt / BLADE_EXTEND];
        r.sheath = was + clamp(+!!shown.flaked - was, -step, step);
        // Bumped, he cannot fire: the arm comes down, as a gun does (above).
        const able = r.repeating && !p.down && !(p.bump && p.stun > 0);
        r.lift = kit.hunter.lift(r.lift ?? kit.hunter.createLift(), able, r.since, p.shots, dt);
      }
      const taken = r.disc;
      r.disc = handOf(p) === 3 ? r.disc + dt : 0;
      // The Hunter's hand hangs by the disc on his belt: once it has it (DISC_DRAW.grab) the arm
      // comes up as for a shot, and the blades unfold up there.
      if (look?.role === ROLE.HUNTER && taken < DISC_DRAW.grab && r.disc >= DISC_DRAW.grab) {
        r.since = dt;
      }
      // Put down by the bolt: a burst of sparks, then more as he comes apart.
      const k = fried(p);
      if (k > 0 && k < 1) {
        if (!r.p.fried) {
          tracer?.shock([p.x, p.y + 1, p.z]);
        }
        for (let i = 0; i < 3; i++) {
          const h = (r.t * 7.3 + i * 0.37) % 1;
          tracer?.spit([p.x + Math.sin(h * 40) * 0.3, p.y + 1.8 * h, p.z + Math.cos(h * 40) * 0.3]);
        }
      }
      if (look?.role === ROLE.HUNTER) {
        // First drawn, his arms are as he is: standing at ease or not, with no ease into it.
        r.ease = kit.hunter.settle(r.ease ?? kit.hunter.settle([0, 0], p, Infinity), p, dt);
      }
      r.trail.update(dt);
      r.t += dt;
      if (isDictator(p.id) || r.deed) {
        // The Dictator's act (dictator/acts/): dead on his knees, he falls from them (r.slain).
        if (p.down && kneels(r.deed) && !(r.p.exec && r.p.lock)) {
          r.slain = { at: [p.x, p.y, p.z], t: -dt };
        }
        r.deed = isDictator(p.id) ? deedOn(r.deed, p, dt, r.s) : undefined;
      }
      r.hurt = p.hp < r.p.hp ? HURT : Math.max(r.hurt - dt, 0);
      r.mad = p.hp < r.p.hp || p.stun > r.p.stun ? MAD : Math.max(r.mad - dt, 0);
      r.grin = felled(r.p, p, id => book.get(id)?.p, others) ? GRIN : Math.max(r.grin - dt, 0);
      r.dt += dt;
      const xeno = r.look?.role === ROLE.XENO;
      r.jab += (thrown(p, xeno) - r.jab) * (1 - Math.exp(-dt * 45));
      const role = r.look?.role;
      // Parried, he keeps the katana in his right fist, his left hand open (katana/ward/).
      let g =
        role !== ROLE.HUNTER && r.ward.open < Infinity
          ? [0.45, 0.9]
          : grasp(p, r.seat, role === ROLE.HUNTER);
      const sp = swapOf(p);
      const feeds = role === ROLE.HUNTER ? p.sided : role !== ROLE.NINJA;
      if (sp >= 0 && feeds && (!kindOf(p) || p.rifled)) {
        // Open flat to slap the pistol's battery or the rifle's cell home (palming()); closed round
        // the cell until then, and back to the handguard's cup after.
        const [, flat] = palming(sp, kindOf(p));
        if (p.rifled) {
          g[0] += (0.9 - g[0]) * ease(span(sp, 0.1, 0.145)) * (1 - ease(span(sp, 0.7, 0.78)));
        }
        g[0] *= 1 - FLAT_OPEN * flat * (p.rifled ? 1 - ease(span(sp, 0.7, 0.78)) : 1);
      }
      if (r.hook) {
        g[0] = kit.ninja.CHAIN_CURL;
        g[1] += (kit.ninja.CHAIN_CURL - g[1]) * r.reel.reap;
      }
      if (look?.role === ROLE.NINJA && bombIn(p) && !p.down) {
        // Round a bomb, open once it has gone, round the next from the sash.
        const th = kit.ninja.throwOf(p, r.wind);
        g[1] = kit.ninja.BALL.curl * (1 - (th ? kit.ninja.openOf(th.motion, th.since) : 0));
        g[0] = kit.ninja.BALL.curl;
      }
      if (r.hold && !!p.mag && !p.reload) {
        // The yumi's draw hand barely closed, hooked at the last joints (hands.ts, ninja/view.ts DRAW).
        g[1] = kit.ninja.DRAW.curl;
      }
      if (r.maul !== undefined && crawled(p) && !p.down && brood.clutching) {
        // Round the legs of the crawler on his face, then slack (survival/crawler/struggle.ts).
        g[0] = g[1] = brood.clutching(r.maul);
      }
      if (throned(p.id) && !p.down) {
        // The Dictator's hands lie open on his throne, drifting, the slapping one opening (dictator/laugh.ts).
        [g[0], g[1]] = curlsOf(r.t);
      }
      // The own player in his own eyes is not one of the others, but he may be the one locked
      // with: his killer is drawn feasting on him or executing him all the same (the user,
      // 2026-12-12: a glory kill's victim did not see it).
      const whom = (id: number | undefined) =>
        others.find(q => q.id == id) ?? (own && own.id == id ? own : undefined);
      r.glory = glory.played?.(
        r.glory,
        p,
        whom,
        dt,
        id => {
          const v = book.get(id);
          return RESTS[skeletonOf(v?.build ?? 0, v?.look?.role === ROLE.XENO)];
        },
        r.drawn,
        id =>
          book.get(id)?.look?.role === ROLE.HUNTER
            ? (z, q) => kit.hunter.hunterPose(z.pos, z.rot, q.at, q.yaw)
            : undefined,
        id => looks?.get(id)?.role === ROLE.HUNTER,
        world && glory.roomIn?.(world),
        id => glory.helmOf?.(looks?.get(id), !!world?.def.helmets) ?? 0,
      );
      r.helm = r.glory && glory.helmOf?.(r.look, !!world?.def.helmets);
      const wielding = glory.wielding?.(r.glory);
      if (wielding) {
        // The host's thrust and cut are not drawn over the move, nor what is left of them after it.
        r.prog = -1;
      }
      r.whole = glory.keeps?.(r.glory);
      if (r.bout) {
        const through = r.clinch ? breaking(r.clinch) : -1;
        bouting(r.bout, p, dt, { prog: r.prog, cut: through < 0 ? (p.cut ?? 0) : CUT.SLASH });
        if (p.wield) {
          g = gripped(r.bout, g, Math.max(r.bout.lent, smooth(r.clinch?.w ?? 0)));
        }
      }
      const held =
        r.glory &&
        glory.trackAt?.(r.glory.killer ? r.glory.move.curls : r.glory.move.foeCurls, r.glory.e);
      if (held && r.glory!.out <= 0) {
        // The fists' glory kill (glory/): both of them.
        [g[0], g[1]] = held;
      }
      const slain = !!r.pinned || (!!r.glory && !r.glory.killer);
      if (r.pinned) {
        [g[0], g[1]] = r.pinned;
      }
      if (slain) {
        // A xeno has none, and one put away stays so.
        r.loose ??= r.s && r.stow < 0.5 ? letFall(r.s) : undefined;
        if (r.loose) {
          r.loose.t += dt;
        }
      } else {
        r.loose = undefined;
      }
      const fists = r.deed?.on && fistsOf(r.deed, p);
      if (fists) {
        [g[0], g[1]] = fists;
      }
      if (
        (xeno || (role === ROLE.HUNTER && (p.wield || bare(p)))) &&
        r.gait.taut > 0 &&
        !wielding
      ) {
        // Its claws, and the Hunter's fingers under his blades, open and working as they stand ready.
        const k = tightness(r);
        [g[0], g[1]] = g.map((c, i) => c + (working(r, i) - c) * k);
      }
      if (r.fours?.hang?.on) {
        // Its claws in the rock, open as they reach for it.
        [g[0], g[1]] = r.fours.hang.grips;
      }
      r.curls = r.curls.map((c, i) => c + (g[i] - c) * (1 - Math.exp(-dt * CLOSE)));
      // A wall jump's pushing hand open flat on the wall at once, then back to the air's curl
      // as the push lets go (gait/kick.ts); a gun stays put away until it has (r.stow).
      const lw = r.gait.leap;
      const push = pushOf(lw);
      r.stow +=
        (+(stowed(p) || push > 0 || slain || (!!r.glory && r.glory.out <= 0 && !wielding)) -
          r.stow) *
        (1 - Math.exp(-dt * RATES.gun));
      if (push > 0) {
        const i = lw.wall > 0 ? 1 : 0;
        r.curls[i] += (PUSH_CURL - r.curls[i]) * push;
      }
      r.shock = p.down ? 0 : Math.max(tracer?.shocked?.(p.id) ?? 0, (r.shock ?? 0) - dt / FADE);
      r.zapHeld = tracer?.held?.(p.id) ?? 0;
      r.blow = thrown(p, xeno) > 0 ? blowOf(p, xeno) : r.blow;
      r.flinch = Math.max(r.flinch - dt / FLINCH[0], 0);
      // A pistol's ball that struck him (combat/pistol.ts). Struck again while still thrown, he goes
      // on from where he is.
      const jolt = tracer?.jolted?.(p.id);
      if (jolt) {
        // From rest at once; still thrown, his way turns to the new one, so that a rifle's rounds on
        // one shoulder then the other do not snap him round.
        r.jolt = r.flinch > 0 && r.jolt ? r.jolt : jolt;
        [r.flinch, r.joltTo] = [1 - FLINCH_UP * thrownBack(r.flinch), jolt];
      }
      // An own melee blow on him: held still, then thrown back (halt.ts).
      const smitten = tracer?.smitten?.(p.id);
      if (smitten) {
        smite(r, p, smitten);
      }
      haltOn(r, dt);
      if (r.jolt && r.joltTo) {
        const e = 1 - Math.exp(-dt * JOLT_TURN);
        const [a, b] = [r.jolt, r.joltTo];
        r.jolt = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
      }
      // A glory kill: the two locked, a xeno and its prey; after it, it slides off him. Or the
      // katana's execution (exec): the other one is where the victim faces.
      const foe = p.lock && p.foe !== undefined ? whom(p.foe) : undefined;
      const mate = foe && !p.exec && xeno != (book.get(foe.id)?.look?.role === ROLE.XENO);
      if (mate) {
        // Smoothed between snapshots, and the same small motions for both.
        const e = GLORY_TICKS - p.lock!;
        const was = r.maul ?? -Infinity;
        if (!r.p.lock || r.fate === undefined) {
          const [k, o] = xeno ? [p, foe] : [foe, p];
          r.fate = kit.xeno.fateOf(k.id, o.id, k.hits);
        }
        r.maul = Math.abs(was - e) > 6 ? e : Math.min(Math.max(was + dt * TICK_HZ, e - 1), e + 1);
        [r.mate, r.mount] = [foe.id, kit.xeno.mounted(GLORY_TICKS - r.maul)];
        r.size = KITS[book.get(foe.id)?.look?.role ?? ROLE.MARINE].size;
      } else {
        r.mount = Math.max((r.mount ?? 0) - dt / FEAST.DROP, 0);
        if (r.maul !== undefined) {
          // Cut short, it is let go of as it stands.
          const done = r.maul >= GLORY_TICKS - 3;
          r.maul =
            !p.down && (done ? xeno : r.mount) ? r.maul + (done ? dt * TICK_HZ : 0) : undefined;
        }
      }
      const on = r.mount ? whom(r.mate) : p.exec ? foe : undefined;
      r.with = on && [on.x, on.y, on.z];
      // Its prey's hands go on its belly as it was last drawn; it eats on a while after the kill.
      r.held = xeno && p.lock && mate ? book.get(r.mate!)?.s?.pos : r.held;
      // Its eyes follow him down, a little late, and stay where he lay before he sinks into the floor.
      const lies =
        xeno && r.maul! < GLORY_TICKS + 85 ? book.get(r.mate!)?.s?.pos[J.CHEST] : undefined;
      const late = 1 - Math.exp(-dt * 7);
      r.eyed = r.maul === undefined ? undefined : lies ? mix(r.eyed ?? lies, lies, late) : r.eyed;
      r.bust = !xeno && r.mount ? book.get(r.mate!)?.s?.pos[J.SPINE] : undefined;
      const fed = r.feed;
      r.feed =
        xeno && r.p.lock && !p.lock && r.mount ? FEAST.FEED[0] : Math.max((r.feed ?? 0) - dt, 0);
      // Done eating, its head comes up the rest of the way slowly (FEAST.LOW).
      r.low = fed && !r.feed ? FEAST.LOW[1] : Math.max((r.low ?? 0) - dt, 0);
      // Where its prey was as it last held him: it stays turned to him while it eats on.
      r.fedOn = xeno && r.with ? r.with : r.feed ? r.fedOn : undefined;
      // The execution's blood: a spurt on the cut down, a burst as his head goes, then the neck.
      // His body tips over from his knee, before the swordsman he knelt to (r.slain).
      const victim = (q: PlayerState) => q.exec === EXEC.VICTIM && !!q.lock;
      r.slain = p.down && r.slain ? { ...r.slain, t: r.slain.t + dt } : undefined;
      // Let go of before the kill and put down, he goes limp from where he is (ragdoll/).
      if (victim(r.p) && p.down && r.killer && r.glory?.cut === undefined) {
        r.slain = { at: r.killer, t: 0 };
      }
      // The xeno's prey, let go of as his head goes: he falls on his side from where it
      // held him, about his right foot.
      if (!xeno && r.p.lock && !r.p.exec && p.down && r.mount && r.with) {
        // Off a crawler's latch he is already on his knee, as the execution's victim (struggle.ts).
        r.slain = { at: r.with, t: 0, pivot: crawled(r.p) ? J.SHIN_R : J.FOOT_R };
      }
      r.killer = victim(p) ? r.with : undefined;
      // Kneeling to fists (a killer with no katana in hand): blood and no sparks, his head burst.
      r.fist = victim(p) ? !!foe && !foe.wield : !!r.fist && !!p.down;
      if (victim(p) && victim(r.p)) {
        const was = EXEC.TICKS - r.p.lock! < EXECUTE.KNEEL[0];
        // The fists' move has its own blood (glory/).
        if (was && !r.pinned && !r.glory && EXEC.TICKS - p.lock! >= EXECUTE.KNEEL[0]) {
          // The Dictator is on his knees already.
          const sunk = r.deed ? SUNK : 0;
          const chest: Vec3 = [p.x, p.y + (r.fist ? 1.05 : 1.25) - sunk, p.z];
          tracer?.gore?.(chest, r.fist ? PUMMEL.SPURT[0] : EXECUTE.WOUND, 2.5, undefined, xeno);
          if (r.fist) {
            tracer?.gore?.([p.x, p.y + 1.5 - sunk, p.z], PUMMEL.SPURT[1], 1.5, undefined, xeno);
          } else {
            tracer?.shock(chest);
          }
        }
      }
      if (victim(r.p) && p.down) {
        const head = r.s?.pos[J.HEAD];
        const neck: Vec3 =
          r.fist && head ? [head[0], head[1] + 0.1, head[2]] : [p.x, p.y + 1.05, p.z];
        if (r.pinned || r.glory) {
          // The move's, below and in its killer's eyes (glory/).
        } else if (r.fist) {
          tracer?.gore?.(neck, PUMMEL.BURST[0], PUMMEL.BURST[1], undefined, xeno);
        } else {
          tracer?.gore?.(neck, EXECUTE.NECK, 3.5, undefined, xeno);
          tracer?.shock(neck);
        }
        r.bleed = EXECUTE.BLEEDING;
      }
      if (r.glory && !r.glory.killer && !r.pinned && r.s && tracer?.gore) {
        const { pos } = r.s;
        glory.spurt?.(
          r.glory,
          () => pos,
          (at, n, speed, dir) => tracer.gore!(at, n, speed, dir, xeno),
          true,
        );
      }
      // An execution's two start on the same small motions, and its victim's ticks run smoothly: the
      // snapshots bring every second one.
      if (p.exec && p.lock && foe) {
        if (!r.p.exec || r.fate === undefined) {
          const [k, o] = p.exec === EXEC.KILLER ? [p, foe] : [foe, p];
          r.fate = kit.xeno.fateOf(k.id, o.id, k.hits);
        }
      }
      if (victim(p)) {
        const e = EXEC.TICKS - p.lock!;
        const was = r.doom ?? -Infinity;
        r.doom = Math.abs(was - e) > 6 ? e : Math.min(Math.max(was + dt * TICK_HZ, e - 1), e + 1);
      } else {
        r.doom = undefined;
      }
      // The katana's execution's swordsman: his ticks into it, smoothed, and on past the kill.
      if (p.exec === EXEC.KILLER && p.lock && p.wield && !p.down && !r.glory) {
        const e = EXEC.TICKS - p.lock;
        const was = r.exe ?? -Infinity;
        const on = book.get(p.foe ?? -1);
        r.stooped = !!on?.deed || !!on?.giant || !!on?.machine || !!on?.goddess;
        r.exe = Math.abs(was - e) > 6 ? e : Math.min(Math.max(was + dt * TICK_HZ, e - 1), e + 1);
      } else if (r.exe !== undefined) {
        const off = r.exe < EXEC.TICKS - 3 || p.down || r.exe > EXEC.TICKS + 40;
        r.exe = off ? undefined : r.exe + dt * TICK_HZ;
      }
      // The fists' execution's killer: his ticks into it, smoothed, his victim's belly and head as
      // last drawn; after the kill they run on for the follow-through, kept where they were.
      if (kit.xeno.pummeling(p) && !r.glory && foe && !p.down) {
        const e = EXEC.TICKS - p.lock!;
        const was = r.pum ?? -Infinity;
        r.pum = Math.abs(was - e) > 6 ? e : Math.min(Math.max(was + dt * TICK_HZ, e - 1), e + 1);
        const v = book.get(foe.id)?.s?.pos;
        const copy = (j: number): Vec3 | undefined => v && [v[j][0], v[j][1], v[j][2]];
        r.prey = { feet: [foe.x, foe.y, foe.z], belly: copy(J.SPINE), head: copy(J.HEAD) };
      } else if (r.pum !== undefined) {
        // Cut short (either went down first): no blow at the air.
        const on = r.pum >= EXEC.TICKS - 3 && !p.down;
        r.pum = on ? r.pum + dt * TICK_HZ : undefined;
        r.pum = r.pum! > EXEC.TICKS + PUMMEL.AFTER[0] + PUMMEL.AFTER[1] ? undefined : r.pum;
      }
      if (r.bleed && r.cut?.at) {
        r.bleed = Math.max(r.bleed - dt, 0);
        r.gore = (r.gore ?? 0) + EXECUTE.BLEED * dt;
        tracer?.gore?.(r.cut.at, Math.floor(r.gore), 1.5, undefined, xeno);
        r.gore %= 1;
      }
      // Its prey's blood as it eats: spurting from his head, a burst as it goes.
      if (xeno && on) {
        const head: Vec3 = [on.x, on.y + 1.55, on.z];
        if (r.p.lock && !p.lock) {
          tracer?.gore?.(head, FEAST.GORE[1], 3.5);
        }
        r.gore = (r.gore ?? 0) + kit.xeno.eating(p.lock ?? 0, r.mount) * FEAST.GORE[0] * dt;
        tracer?.gore?.(head, Math.floor(r.gore), 2.5);
        r.gore %= 1;
        // And from his thighs, where its feet grip them, a leg at a time, dripping down.
        if (p.lock) {
          const [rate, across, up] = FEAST.GRIP;
          const [dx, dz] = [on.x - p.x, on.z - p.z];
          const d = Math.hypot(dx, dz) || 1;
          r.grip = (r.grip ?? 0) + rate * r.mount * dt;
          for (; r.grip >= 1; r.grip--) {
            const side = (r.drops = (r.drops ?? 0) + 1) % 2 ? across : -across;
            tracer?.gore?.([on.x - (dz / d) * side, on.y + up, on.z + (dx / d) * side], 1, 0.5);
          }
        }
      }
      // A blow of his fists the host counted: the nearest he reaches, in his arc, flinches.
      const hit = world && bare(p) && p.hits != r.p.hits && p.swing;
      if (hit) {
        const near = strike(
          world,
          p,
          others.filter(q => q.id != p.id),
          blowing(p, xeno),
        );
        const d = (q: PlayerState) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
        const foe = near.sort((a, b) => d(a) - d(b))[0];
        const fr = foe && book.get(foe.id);
        if (fr) {
          [fr.flinch, fr.jolt] = [1, undefined];
        }
      }
      hanging(r, p, dt);
      giant(r, p, dt);
      machine(r, p, dt);
      goddess(r, p, dt);
      if ((r.giant || r.machine || r.goddess) && p.down) {
        // He tips over from his knees (stance.ts), no rag.
        r.slain ??= { at: [p.x, p.y, p.z], t: 0 };
      }
      limp(r, p, dt, world);
      r.p = { ...p };
    } else {
      const made = createRunner(p, seat, build, look, false, false, deck);
      made.sheath = +(look?.role === ROLE.HUNTER && !!shown.flaked);
      // First seen with the laser in hand, his arm is folded already.
      made.lift = made.sheath ? { ...kit.hunter.createLift(), ready: 1 } : undefined;
      brood.rouse?.(made, p, dt, book);
      giant(made, p, dt);
      machine(made, p, dt);
      goddess(made, p, dt);
      book.set(p.id, made);
    }
    book.get(p.id)!.empty = empty;
    const now = book.get(p.id)!;
    if (!now.pinned) {
      now.trophy =
        now.glory &&
        glory.trophyAt?.(
          now.glory,
          rest([p.x, p.y, p.z], p.yaw, skeletonOf(now.build ?? 0, look?.role === ROLE.XENO)),
          look?.role === ROLE.HUNTER
            ? (z, q) => kit.hunter.hunterPose(z.pos, z.rot, q.at, q.yaw)
            : undefined,
        );
    }
    oneArmed(now, dt, !r, tracer);
    track(now, dt, ground(world, p.y), !r, tracer);
    // A crawler bleeds none.
    // A survival xeno's pool spreads from when it fell; one first seen down lies in a full one.
    const run = book.get(p.id)!;
    const fell = run.pool === undefined;
    run.pool =
      p.down && isSurvival() && run.look?.role === ROLE.XENO && !kinOf(p.id)
        ? r
          ? (run.pool ?? 0) + dt
          : POOL_GROW
        : undefined;
    // Seen falling: its acid bursts out of it (a close kill's splash burns, survival/acid.ts).
    if (r && fell && run.pool !== undefined) {
      tracer?.gore?.([p.x, p.y + SPLASH_AT, p.z], SPLASH_DROPS, SPLASH_SPEED, undefined, true);
    }
  }
};

/** The pose with the right arm `k` of the way to holding the gun's grip at `grip`, its axes `ax` (aimed(), shouldered()). */
export const lifted = (
  pose: Pose,
  s: ReturnType<typeof solve>,
  [grip, ax]: [Vec3, Vec3[]],
  k: number,
  kind = 0,
  /** The elbow keeps the side it hangs on as the arm starts up, and goes to the hold's with `k`. */
  hung = false,
  /** Where the elbow goes instead, as a way from the arm's line, and how much of the way to it. */
  elbow?: [Vec3, number],
): Pose => {
  const rot = pose.rot.slice();
  const q = { ...pose, rot };
  // The grip's tilt and place in the hand, as the weapon's kind has them (tiltOf(), holdOf()).
  const [tilt, [far, palm]] = [tiltOf(kind), holdOf(kind)];
  const [uh, fh] = [ax[0], ax[2].map((v, i) => v * tilt[1] - ax[1][i] * tilt[0]) as Vec3];
  const wrist = grip.map((v, i) => v - far * fh[i] + palm * uh[i]) as Vec3;
  // The elbow out and down; at the hip (HIP_POLE) up and out over the flak shotgun's stock, and
  // back behind the rocket launcher's grip, so the wrist stays within a man's bend.
  const [back, down] = HIP_POLE[kind] ?? [0, 1];
  const to = wrist.map((v, i) => s.pos[J.HAND_R][i] + (v - s.pos[J.HAND_R][i]) * k) as Vec3;
  let pole: Vec3 = [uh[0] * 0.7 - back * fh[0], -down, uh[2] * 0.7 - back * fh[2]];
  if (hung) {
    const [a, b] = [s.pos[J.ARM_R], s.pos[J.HAND_R]];
    const off = unit(sub(s.pos[J.FOREARM_R], mix(a, b, 0.5)));
    pole = mix(off, pole, k);
  }
  if (elbow) {
    pole = mix(unit(pole), elbow[0], elbow[1]);
  }
  let arm = s;
  if (HIP_POLE[kind]) {
    // At the hip the shoulder moves with a jump's or a stride's swing while the gun keeps its
    // line: the elbow turns about the arm's reach so that the wrist stays within its side bend,
    // and where no turn of it is enough the shoulder draws back or forward, whichever brings the
    // wrist nearer its limit (neither when both fall further short).
    const sh = s.pos[J.ARM_R];
    const [l1, l2] = [dist(sh, s.pos[J.FOREARM_R]), dist(s.pos[J.FOREARM_R], s.pos[J.HAND_R])];
    const [p0, short] = poleWithin(sh, to, uh, fh, pole, l1, l2);
    pole = p0;
    if (short > 0) {
      // The shoulder turns on the collarbone about its upright: both ways tried where it goes.
      const c = J.CLAVICLE_R;
      const up = turn(s.rot[c], [0, 1, 0]);
      const draw = Math.min(WRIST_BACK[0] * short, WRIST_BACK[1]);
      let [best, way] = [short, 0];
      for (const sd of [-1, 1]) {
        const at = add(s.pos[c], rotate(sub(sh, s.pos[c]), mix([0, 0, 0], up, sd * draw)));
        const [p1, s1] = poleWithin(at, to, uh, fh, p0, l1, l2);
        if (s1 < best) {
          [best, way, pole] = [s1, sd, p1];
        }
      }
      if (way) {
        // The arm carried round with it, as solve() would have it, for reach().
        const w = axis(up, way * draw);
        rot[c] = mul(rot[c], axis([0, 1, 0], way * draw));
        arm = { pos: s.pos.slice(), rot: s.rot.slice() };
        for (const j of [c, J.ARM_R, J.FOREARM_R, J.HAND_R]) {
          arm.rot[j] = mul(w, s.rot[j]);
          arm.pos[j] = add(s.pos[c], turn(w, sub(s.pos[j], s.pos[c])));
        }
      }
    }
  }
  reach(q, arm, J.ARM_R, to, pole);
  // Laid on its bend: from an arm swung the other way (a jump's), reach() leaves it wrung.
  hinged(q, J.ARM_R, pole);
  rot[J.HAND_R] = slerp(rot[J.HAND_R], mul(inv(solve(q).rot[J.FOREARM_R]), frame(uh, fh)), k);
  return q;
};
