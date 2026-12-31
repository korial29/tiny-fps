import { HALT_CATCH } from './data/pose';
import { GESTURE_BACK, GESTURE_STILL, GESTURE_YIELD } from '../xeno/swipe/data';
import { DASH_COOLDOWN, DASH_TICKS } from '../../shared/constants/movement';
import { onChain } from '../../shared/ninja/grapple';
import { speedOf, sprinting } from '../../shared/physics';
import { CUT, MODE } from '../../shared/types';
import { noted } from '../ragdoll/off';
import { breaking, struggle } from '../duel/clinch';
import { strokeRate } from '../gait/moves';
import { kindOf } from '../gun/kinds';
import { marked } from '../ninja/crossbow/marked';
import { handOf } from '../gun/reload';
import { parrying } from '../katana/poses';
import { boutOf, handsOf } from '../gladius/bearer';
import { boutOn } from '../gladius/motion/state';
import { flowing, progress, rateOf } from '../katana/progress';
import { wardOn } from '../katana/ward/state';
import { HARPOON_DRAW } from '../hunter/harpoon/constants';
import { clamp } from './constants';
import { SHEATHE } from './data/draw';
import { ON } from './data/left-hand';
import { CROSSBOW_KIND } from './reload-view';
import { FRESH_KICK, RISING, WIDE } from './data/motion';
import { TOWARD } from './fingers';
import { RATES, floorOf, stowed } from './motion';
import type { Body } from './types';
import type { BodyState } from './state';
import { rocketed } from '../../shared/repeater/rounds';
import { kit } from '../classes/kit';
import { deckOf, onDeck, underfoot } from '../gait/deck';

export const updateOf =
  (st: BodyState): Body['update'] =>
  (p, dt, k = 0, aspect = WIDE, foe, size) => {
    // A fresh kick is the harpoon's shot: its bolt leaves the tube; the reload feeds the next.
    st.harpoonShot = k > st.kick + FRESH_KICK ? 0 : st.harpoonShot + dt;
    st.kick = k;
    st.wide = aspect;
    // The own melee hit's hold: the own view's play head stands still, then makes the lag up.
    const { halt } = st;
    if (halt.left > 0) {
      halt.lag += Math.min(dt, halt.left);
      halt.left = Math.max(halt.left - dt, 0);
    } else {
      halt.lag = Math.max(halt.lag - dt * HALT_CATCH, 0);
    }
    if (!p) {
      st.me = st.told = undefined;
      return;
    }
    // The ninja's crossbow takes the launcher's fields: held as a rifle, not as a launcher.
    p = marked(p, st.ninja);
    st.cannon = st.hunter ? kit.hunter.unfold(st.cannon, !!p.railed && !p.down, dt) : 0;
    // The shoulder cannon leaves his hands free: they move as with no weapon (handsFree()).
    st.railed = st.hunter && !!p.railed;
    // So does the wrist laser, its arm up as he fires alone (below).
    st.repeating = st.hunter && !!p.flaked;
    st.raised = kit.hunter.raise(st.raised, st.repeating && !p.down, dt);
    // The last shot was its rocket, as long as its kick is seen (a round ends it).
    const rocket = rocketed(p);
    if (st.railed || st.repeating) {
      p = kit.hunter.handsFree(p);
    }
    // A running landing barge carries him: he stands on its deck, and moves against it (deck.ts).
    const deck = deckOf(st.world, p);
    p = onDeck(p, deck);
    st.gait.deck = deck;
    const floor = st.world && floorOf(underfoot(st.world), p.y);
    st.bout =
      st.ninja || st.xeno || st.hunter || (!p.wield && st.me && p.shots !== st.me.shots)
        ? undefined
        : boutOf(st.bout, p, undefined, true);
    st.sabre = !!(p.blade || p.wield) && !st.ninja && !st.xeno && !st.hunter;
    // With the sabre his gait and his own body have his hands empty: it is laid over them (pose-finish.ts).
    const hands = handsOf(st.bout, p);
    st.gait.update(hands, dt, floor, undefined, st.world);
    if (st.xeno) {
      st.fours.update(p, dt, floor);
      st.swim.update(p, dt);
      noted(p);
      kit.xeno.swipeOn(st.swipe, p, dt);
      const still =
        p.ground &&
        !p.down &&
        p.vx * p.vx + p.vz * p.vz < GESTURE_STILL * GESTURE_STILL &&
        kit.xeno.spent(st.swipe);
      st.calm = clamp(st.calm + (still ? dt / GESTURE_BACK : -dt / GESTURE_YIELD));
      kit.xeno.lope(st.lope, p, dt, st.swipe);
      st.clung = p.mode == MODE.CLING || (st.clung && st.fours.weight > ON);
    }
    // A new shot with the disc in hand is a throw (gun.ts STRIKE.DISK): the arm sweeps it out.
    st.discThrow =
      st.hunter && p.rifled && st.me && p.shots !== st.me.shots ? 0 : st.discThrow + dt;
    if (st.me && p.shots !== st.me.shots) {
      st.loosed = 0;
      st.rocketed = rocket;
    } else {
      st.loosed += dt;
    }
    if (st.hunter) {
      kit.hunter.lift(st.fist, st.repeating && !p.down, st.loosed, p.shots, dt);
    }
    if (st.ninja) {
      kit.ninja.windOn(st.wind, p, dt);
      kit.ninja.reelOn(st.reel, st.chained, dt, p);
    }
    const out = st.hunter && !!p.clip;
    st.discBack = st.discOut && !out ? 0 : st.discBack + dt;
    st.discOut = out;
    const now = handOf(p);
    // His pistol (`sided`) is held in the right hand alone, as the marine's: no harpoon pose.
    st.harpoonDraw =
      st.hunter && now === 0 && !p.sided ? Math.min(1, st.harpoonDraw + dt / HARPOON_DRAW) : 0;
    st.discHeld = st.hunter && now === 3 ? st.discHeld + dt : 0;
    const f = st.fresh(p);
    st.first = now !== st.drawn ? f : st.first && !(st.me?.reload && !p.reload);
    st.since = now !== st.drawn || (st.me?.reload && !p.reload) ? 0 : st.since + dt;
    st.drawn = now;
    if (now === 0 || now >= 2) {
      [st.gunKind, st.gunSided] = [p.crossbow ? CROSSBOW_KIND : kindOf(p), !!p.sided];
    }
    st.me = { ...hands };
    st.clock += dt;
    st.swimPh = p.mode == MODE.SWIM ? (st.swimPh + dt * strokeRate(speedOf(p))) % 1 : st.swimPh;
    st.parry += dt;
    st.braced = parrying(st.parry);
    struggle(st.clinch, p, foe, dt, size);
    const through = breaking(st.clinch);
    st.me.cut = through < 0 ? p.cut : CUT.SLASH;
    st.told = hands === p ? st.me : { ...p, cut: st.me.cut };
    const cut = Math.max(progress(st.cut, p, dt), through);
    if (cut >= 0 && cut < st.cut - 0.5) {
      // The next cut has started under a hold: it is on its time, what was drawn worn off (flow.ts).
      [st.halt.left, st.halt.lag] = [0, 0];
    }
    st.cut = cut;
    // As drawn: held at the impact through the own hit's hold (Body.halt()), then making it up.
    st.prog = st.cut < 0 ? st.cut : Math.max(st.cut - st.halt.lag * rateOf(p), 0);
    // The Hunter's wrist blades and a lock's break keep the cuts as the others see them.
    st.flow.own = !st.hunter && through < 0;
    flowing(st.flow, st.me, st.prog);
    wardOn(st.ward, p, st.prog, dt);
    if (st.bout) {
      boutOn(st.bout, p, dt, { prog: st.prog, cut: st.me.cut ?? 0 });
    }
    st.trail.update(dt);
    const walks = p.mode == MODE.GROUND || p.mode == MODE.CROUCH || p.mode == MODE.WALLRUN;
    const dash = p.dash > DASH_COOLDOWN - DASH_TICKS;
    const air = (p.mode == MODE.AIR || onChain(p.mode)) && !dash;
    const to = {
      amp: walks ? clamp(speedOf(p) / 9) : 0,
      sprint: +sprinting(p),
      air: +air,
      rise: +(air && p.vy > RISING),
      dash: +dash,
      // On a ledge, or the right hand on a vault's top as long as the first person shows it there.
      plant: Math.max(+(p.mode == MODE.HANG || p.mode == MODE.CLIMB), st.gait.vault.view),
      wall: +(p.mode == MODE.WALLRUN),
      slide: +(p.mode == MODE.SLIDE),
      // A bump's stumble keeps the gun in hand, dipped (play/effects.ts): not the reel's.
      stun: +(p.stun > 0 && !p.bump),
      // Weapons are put away on a wall unless the rail gun's bolt is going out: a hand on the
      // wall, the other swinging with the stride. This also keeps the rifle's left hand from
      // staying locked to its handguard while wall-running.
      // By the weapon in hand (handOf()), not the one carried: none with the fists chosen, though
      // the pistol is still in the bag.
      gun: +(!stowed(p) && (now === 0 || now >= 2)),
      blade: +(!!hands.wield && !p.down && p.mode != MODE.SWIM),
      // A glory kill's hold (room.ts feast()): the xeno's, with no blade in it.
      feast: +(st.xeno && !!p.lock && !p.down),
      swim: +(p.mode == MODE.SWIM),
    };
    // The blades put away for the wrist laser: the arm waits for them to slide in (draw.ts).
    const sheathing = st.repeating && !st.fist.fired && !p.down;
    to.blade = sheathing && st.since < SHEATHE.stay ? st.w.blade : to.blade;
    for (const n of Object.keys(RATES) as (keyof typeof RATES)[]) {
      const rate = sheathing && n === 'blade' ? SHEATHE.down : RATES[n];
      st.w[n] += (to[n] - st.w[n]) * (1 - Math.exp(-dt * rate));
    }
    const [tx, tz] = TOWARD[p.wall];
    // Right of a body that faces `yaw` is (cos, -sin): the wall's side is its dot with it.
    st.side +=
      (clamp(tx * Math.cos(p.yaw) - tz * Math.sin(p.yaw), -1, 1) - st.side) *
      (1 - Math.exp(-dt * 10));
    // Where the hands took the ledge, kept as the climb moves the body in over the top.
    if (p.edge && (p.mode == MODE.HANG || (p.mode == MODE.CLIMB && p.y < p.edge))) {
      st.grip = { x: p.x, y: p.edge, z: p.z, dx: tx, dz: tz };
    }
  };
