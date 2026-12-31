import { CROSSBOW_KIND, kin } from './reload-view';
import { bombIn, throwHand, hookIn } from '../ninja/wind';
import { CHARGE_TAP, HEAT_MAX, HUNTER_CELLS } from '../../shared/constants/guns';
import { strainOf } from '../tesla/tremor';
import { powerOf } from '../../shared/gun';
import { ROLE } from '../../shared/kit';
import { pouch } from '../soldier/pouch';
import {
  GUN_ON,
  axes as gunAxes,
  grip as gunGrip,
  pressAt,
  poke,
  thumbTo,
  tune,
  charge,
  power,
  swapOf,
} from '../gun/reload';
import { ease, span } from '../shape/ease';
import { kindOf } from '../gun/kinds';
import { cycleOf } from '../gun/rocket/cycle';
import { held, cellsOf, tip } from '../gun/held';
import { BLAZE, blaze } from '../gun/flak/blaze';
import { FLAK_FIST, FLAK_MUZZLES } from '../gun/flak/constants';
import { PLASMA_FIST } from '../gun/plasma/constants';
import { wornBracelet } from '../gladius/bracelet';
import { sabre, shieldOut } from '../gladius/worn';
import { stroking } from '../katana/progress';
import type { Blade } from '../katana/trail';
import { ends, held as sword } from '../katana/sword';
import { BLADE_EXTEND, wristBlades, wristHousing, wristEnds } from '../katana/wrist';
import { add, basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { scratch } from '../verts';
import { JOINT as J, axis, mul, turn as spin } from '../rig';
import { armor } from '../armor/wear';
import { COVER } from '../armor/regions/types';
import { rankedOf } from '../armor/rank/pieces';
import { clothOf, lighten, liveryOf } from '../deathmatch/livery';
import { HARPOON_GONE, HARPOON_OUT } from '../hunter/harpoon/constants';
import { REGION, palette } from '../skin/head';
import { beast, body, rounded, skin } from '../skin/pose';
import { gash } from '../skin/gash';
import { armOff } from '../ragdoll/off';
import { LIMB } from '../../shared/types';
import { expand, mesh } from '../render/store';
import { FEET, clamp, made } from './constants';
import { HUNTER_HAND } from './fingers';
import { ownClaws } from './claws';
import { hands, palmsOf } from './hands';
import { HELD_SHADE } from './data/clutch';
import { holderOf } from '../jarl/state';
import { stepped } from './grip-steps';
import {
  armTurn,
  cannonInView,
  cannonVertices,
  drawHunterPart,
  hunterView,
  postVertices,
} from './hunter';
import { placeRigid } from './reach';
import type { Body } from './types';
import type { BodyState } from './state';
import {
  BLADES_OUT,
  BLADE_LIGHT,
  DARK_FROM,
  DARK_TO,
  GREY,
  GROW,
  GROW_LATE,
  HARPOON_VIEW,
  HOOK_IN,
  HUNTER_BELT,
  HUNTER_CLOTH,
  HUNTER_TONE,
  HUNTER_UPPER,
  IN_HAND,
  LEVER,
  PRESSED,
  STREAK,
  SHEATHE,
} from './data/draw';
import { BOOT } from '../soldier/data/draw';
import { CLOTH, SLATE } from '../ninja/data/mask';
import { WHITE } from '../armor/regions/table';
import { FOOT_TIP } from '../xeno/data/limbs';
import { PART } from '../xeno/data/parts';
import { HOOKED } from '../xeno/data/tail';
import { behind } from './halt';
import { DISC_DRAW, DISC_HOLD, DISC_SPREAD, DISC_HOOK } from '../hunter/data/disc';
import { wet } from '../xeno/data/common';
import { kit } from '../classes/kit';

export const drawOf =
  (st: BodyState, pose: Body['pose']): Body['draw'] =>
  (out, eye, yaw, pitch, roll = 0, team = GREY, pieces, view) => {
    const s = pose(eye, yaw, pitch, roll);
    if (s) {
      palmsOf(s, st.palms);
      // An armoured suit (see palette()): its gloves cover the fingers too; white armour in space,
      // else in the team's colour.
      const helmets = !!st.world?.def.helmets;
      // A ranked marine's or ninja's own plates are his rank's (soldier/draw.ts): none, his jacket.
      const ranked = st.xeno || st.hunter ? undefined : rankedOf(st.rank);
      const cover = ranked?.cover ?? COVER.ALL;
      const armour = !!st.world?.def.armor && (!!(cover & ~COVER.HEAD) || helmets);
      const role = st.ninja
        ? ROLE.NINJA
        : st.hunter
          ? ROLE.HUNTER
          : st.xeno
            ? ROLE.XENO
            : undefined;
      const worn = clothOf(team, role);
      // In the Jarl's fist his plates are in the giant's shade, a hand from the eye: in the sun there
      // their gloss turned a red's to a glowing pink.
      const color = armour && st.me && holderOf(st.me.id) ? worn.map(v => v * HELD_SHADE) : worn;
      const suit = armour && !st.ninja && !st.xeno && !st.hunter;
      const { plate, accent, breast } = liveryOf(color, role, helmets);
      const colors = palette(
        st.hunter ? HUNTER_CLOTH : st.ninja ? SLATE : st.xeno ? CLOTH : color,
        undefined,
        undefined,
        suit,
        st.hunter ? HUNTER_TONE : st.tone,
      );
      // Without plates, the marine's combat uniform, as the others see it (soldier/draw.ts).
      const uniform = !armour && !helmets && !st.ninja && !st.xeno && !st.hunter;
      if (uniform) {
        kit.fatigues.dye(colors);
        lighten(colors, color);
      }
      if (st.hunter) {
        colors[REGION.PANTS] = HUNTER_HAND;
        colors[REGION.UPPER] = HUNTER_UPPER;
        colors[REGION.GLOVE] = HUNTER_HAND;
        colors[REGION.BELT] = HUNTER_BELT;
      }
      if (st.ninja || st.xeno) {
        const { PANTS, UPPER, GLOVE, BELT } = REGION;
        // His belt is cut in a V by armor(), as on the others (soldier.ts).
        const cloth = st.ninja ? SLATE : CLOTH;
        [colors[PANTS], colors[UPPER], colors[GLOVE], colors[BELT]] = [
          cloth,
          st.ninja ? BOOT : cloth,
          cloth,
          cloth,
        ];
        if (st.ninja) {
          kit.ninja.garb.dye(colors);
        }
      }
      const from = out.length;
      if (st.xeno) {
        const { PANTS, UPPER, GLOVE, JACKET, TRIM, SOLE, BELT } = REGION;
        const chitin = wet();
        for (const k of [PANTS, UPPER, GLOVE, JACKET, TRIM, SOLE, BELT]) {
          colors[k] = chitin;
        }
        kit.xeno.armTones(colors);
      }
      // A rifle's round burst an arm off it (ragdoll/arm.ts): its own view without it.
      const arm = st.xeno && st.me ? armOff(st.me) : LIMB.NONE;
      const own = st.xeno
        ? kit.xeno.forearmed(arm ? gash(2, arm)[0] : beast(2))
        : uniform
          ? kit.fatigues.body(2, st.build)
          : st.ninja
            ? kit.ninja.garb.body(2, st.build)
            : st.hunter
              ? rounded(2, st.build)
              : body(2, st.build);
      skin(out, own, s, colors, undefined, st.xeno ? colors[REGION.JACKET] : undefined);
      if (st.xeno) {
        // Its feet, the skin's legs ending at the ankles (soldier.ts draws them on the others).
        // The runners' close ones (partsOf()), made once, carried here.
        const close = kit.xeno.partsOf(3);
        for (const [side, [f, t]] of FEET.entries()) {
          const [foot, toes] = [close[PART.FOOT], close[side ? PART.TOES_R : PART.TOES]];
          expand(out, { m: mesh(foot.key, made(foot)), q: s.rot[f], t: s.pos[f], k: 1 });
          const at = add(s.pos[f], spin(s.rot[f], FOOT_TIP));
          expand(out, { m: mesh(toes.key, made(toes)), q: s.rot[t], t: at, k: 1 });
        }
        // Its tail (the user, 2026-11-16: seen in the own view as the katana is), only while it
        // strikes: round the hip or over the shoulder, into the view.
        // Held at its impact through a landed hit's hold (Body.halt(), the user, 2026-12-22): drawn
        // the hold's lag behind, as if its swing had that many ticks more to run.
        const lash = st.me ? kit.xeno.lashOf(behind(st.me, st.halt.lag), st.clock) : HOOKED;
        if (lash != HOOKED) {
          // Plain (-1), not in chitin: swept in the world's frame, its grain would swim as it strikes.
          kit.xeno.tail(out, s, st.clock, 0, lash, color, 2, 0, st.me, undefined, -1);
        }
      }
      // The ninja's own plates in his team's colour (soldier.ts).
      if ((armour && !st.xeno && !st.hunter) || st.ninja) {
        armor(
          out,
          from,
          own,
          true,
          plate,
          st.ninja,
          accent,
          !armour,
          view,
          helmets && !st.ninja,
          breast,
          cover,
        );
      }
      // The shoulder bells of the plated suit, as the others wear them (soldier/gear.ts): its
      // plates leave the shoulders and the top of the chest bare under them, and without them the
      // own view showed the suit through gaps beside the chest plate (the user, 2026-12-08). Not
      // the ninja's pads: they stand up beside the neck, a few centimetres from the eye, and the
      // near plane cut them looking down.
      if (suit && cover & COVER.ARMS) {
        kit.ninja.pads(out, s, st.build, plate ?? WHITE, true, accent, false, pieces, true, true);
        // The Jarl's den: their colour in his fist (HELD_SHADE) made with the first own view, not at the grab (2 ms).
        if (st.world?.def.den && pieces && st.shaded !== `${team}`) {
          st.shaded = `${team}`;
          const held = liveryOf(
            worn.map(v => v * HELD_SHADE),
            role,
            helmets,
          );
          const [own, trim] = [held.plate ?? WHITE, held.accent];
          scratch(v => kit.ninja.pads(v, s, st.build, own, true, trim, false, [], true, true));
        }
      }
      if (st.hunter) {
        for (const part of hunterView(st.build)) {
          // The hip's disc is in his hand while it is the weapon, and not on him until he finds
          // it on a rack (the user, 2026-11-26).
          // Chosen, it stays on the belt until the hand has it (DISC_DRAW.grab).
          const noDisc =
            (!!st.me?.rifled && st.discHeld >= DISC_DRAW.grab) ||
            (!!st.me && (st.me.rifle ?? -1) < 0);
          // In a glory kill the laser's mount would come across the picture as he stoops (glory/).
          const across = !!st.laid && part.key.includes('Laser ');
          if (!across && !(noDisc && part.key.endsWith('Flying disc'))) {
            drawHunterPart(out, part, s, pieces);
          }
        }
        // The wrist computer on the left bracer, its glyphs the cannon's shots left. Not drawn
        // while the left hand is on the harpoon: the forearm rolls as it comes up to the grip,
        // and the computer would be seen on it at first and then turn out of sight (the user,
        // 2026-11-24).
        if (!st.harpoonDraw) {
          const shots = st.me?.cap ?? HUNTER_CELLS;
          placeRigid(
            out,
            `wrist computer ${shots}`,
            kit.hunter.wristComputer(shots),
            s.rot[J.FOREARM_L],
            s.pos[J.HAND_L],
            pieces,
          );
        }
        // The shoulder cannon, from the camera: stowed, it is out of sight and not drawn.
        if (st.cannon > 0) {
          const [hinge, q] = cannonInView(st.cannon, st.target);
          const view = mul(
            mul(axis([0, 1, 0], yaw), axis([1, 0, 0], pitch)),
            axis([0, 0, 1], -roll),
          );
          const [r, u, f] = basis(yaw, pitch, roll);
          const at = [0, 1, 2].map(
            i => eye[i] + r[i] * hinge[0] + u[i] * hinge[1] + f[i] * hinge[2],
          ) as Vec3;
          placeRigid(out, 'hunter view cannon', cannonVertices(), mul(view, q), at, pieces);
          // Its post, from the shoulder up to the hinge.
          placeRigid(
            out,
            'hunter view post',
            postVertices(),
            mul(view, armTurn(kit.hunter.folded(st.cannon))),
            at,
            pieces,
          );
        }
      }
      if (!st.ninja) {
        pouch(out, s.pos[J.PELVIS], s.rot[J.PELVIS]);
      }
      if (st.ninja) {
        // His forearm guards over the bracers, close (ninja/kote.ts).
        kit.ninja.kote(2, st.build, accent).forEach((v, i) => {
          const [hand, arm] = i ? [J.HAND_L, J.FOREARM_L] : [J.HAND_R, J.FOREARM_R];
          placeRigid(
            out,
            `kote own ${st.build} ${accent} ${i}`,
            v,
            s.rot[arm],
            s.pos[hand],
            pieces,
          );
        });
        kit.ninja.blades(out, s.pos[J.PELVIS], s.rot[J.PELVIS], st.build);
        kit.ninja.drape(
          out,
          s,
          st.build,
          st.clock,
          st.me ? Math.hypot(st.me.vx, st.me.vz) : 0,
          breast ? plate : undefined,
          1,
        );
      }
      // The right thumb presses the button of the katana or the plasma gun as it comes on.
      const tk = st.me?.wield ? 1 : st.me ? kindOf(st.me) : -1;
      // It throws the flak shotgun's top lever as a reload breaks it open, and lets it go: a flick
      // on and off, its way between them through the top strap (flak.reload.test.ts).
      const lever = tk == 4 && st.me ? swapOf(st.me, kin(st)) : -1;
      const push =
        lever >= 0
          ? +(lever > 0 && lever < LEVER)
          : st.me &&
              !st.harpoonDraw &&
              swapOf(st.me, kin(st)) < 0 &&
              ((tk == 1 && st.grasp > IN_HAND) || (tk == 0 && st.hold > IN_HAND))
            ? poke(st.since, st.pressOf(tk))
            : 0;
      // The plasma pistol in the hand (not the Hunter's, the ninja's or a xeno's): the index
      // on its trigger, the thumb laid along its left flank toward the button it presses.
      const plasma = tk == 0 && !st.hunter && !st.ninja && !st.xeno ? st.hold : 0;
      const thrown =
        st.ninja && st.me ? kit.ninja.throwOf(st.me, st.wind, kit.ninja.OWN) : undefined;
      const opened = thrown
        ? kit.ninja.openOf(thrown.motion, thrown.since) * thrown.w * st.hold
        : 0;
      const ball = st.ninja && !!st.me && bombIn(st.me);
      // Moving, the grip in steps (grip-steps.ts): a hand is built once a step, not once a frame.
      if (st.xeno) {
        // The xeno's hands stay half open, its claws out: it rakes, it does not punch. Each digit
        // on its own, smooth (claws.ts), not in the grip's steps, which jerked them at rest.
        ownClaws(out, s, st.curls, st.digits, st.splay, arm);
      } else {
        const g = stepped(st.steps, st.clock, [
          st.curls[0],
          st.curls[1],
          st.pointing,
          // The flak shotgun's and the plasma pistol's index on their triggers.
          tk == 4 ? FLAK_FIST.point * st.hold : Math.max(st.poking, PLASMA_FIST.point * plasma),
          // On the yumi's string, the thumb relaxed toward the palm (ninja/view.ts DRAW).
          // Round a ninja's bomb, the thumb closed on it (ninja/bomb/motions.ts).
          st.bow
            ? st.bow.tuck
            : ball
              ? kit.ninja.BALL.push * (1 - opened) * st.hold
              : Math.max(push, PLASMA_FIST.thumb * plasma),
          st.cupping,
          // The fingers fanned out over the disc's hub (the user, 2026-11-23).
          // The ninja's fingers fanned out as the hand opens after a throw (ninja/grip.ts).
          st.hunter && st.me?.rifled && st.discIn()
            ? DISC_SPREAD
            : 1 + (kit.ninja.OPEN_SPREAD - 1) * opened,
          st.bow ? kit.ninja.DRAW.little * st.bow.tuck : 0,
          st.fan,
          st.bow ? st.bow.hook : st.hunter && st.me?.rifled && st.discIn() ? DISC_HOOK : 0,
        ]);
        // Her hand: the same one, smaller about the wrist, so it closes on the same grips.
        hands(
          out,
          s,
          st.build,
          [g[0], g[1]],
          st.hunter ? HUNTER_HAND : colors[7],
          st.hunter ? HUNTER_HAND : suit ? colors[7] : colors[3],
          {
            point: g[2],
            poke: g[3],
            push: g[4],
            to: st.bow
              ? kit.ninja.DRAW.thumb
              : ball
                ? kit.ninja.BALL.thumb
                : thumbTo(Math.max(tk, 0)),
            cup: g[5],
            lights: suit && !helmets,
            claws: st.hunter ? 'short' : false,
            spread: g[6],
            little: g[7],
            fan: g[8],
            hook: g[9],
            // The ninja's glove (ninja/tekko.ts), its plate matte: frame vertices keep no rest place for the steel's scratches.
            kote: st.ninja ? -1 : undefined,
            fit: !st.ninja && !st.hunter,
          },
        );
      }
      // Not before the sabre has left the hand for his belt.
      if (st.hold > IN_HAND && !st.bout?.hilt) {
        // The gauge lights once a press is more than a tap: the strength the shot would have.
        // The Hunter's pistol keeps its battery apart from his harpoon's (`sideMag`).
        // Put away, the hand still holds the last gun in it, not the harpoon (gunKind).
        const sided = st.drawn === 0 || st.drawn >= 2 ? !!st.me?.sided : st.gunSided;
        const mag = sided ? st.me?.sideMag : st.me?.mag;
        const level =
          st.me && !(st.ninja && throwHand(st.me) >= 0) && (st.me.charge ?? 0) >= CHARGE_TAP
            ? Math.min(powerOf(st.me.charge!), mag ?? 0)
            : 0;
        const kind = st.drawn === 0 || st.drawn >= 2 ? (st.me ? kindOf(st.me) : 0) : st.gunKind;
        const rail = kind == 2;
        const sp = st.me ? swapOf(st.me, kin(st)) : -1;
        const on = st.since - Math.max(st.pressOf(kind), 0);
        const bolts = st.drawn === 0 || st.drawn >= 2 ? st.me?.crossbow : kind == CROSSBOW_KIND;
        if (st.ninja && bolts && st.me) {
          kit.ninja.heldCrossbow(
            out,
            s.pos[J.HAND_R],
            s.rot[J.HAND_R],
            2,
            st.me,
            clamp(st.hold * GROW - GROW_LATE),
            {
              swap: sp,
              carry: st.carried,
              list: pieces,
              from: {
                id: st.me.id,
                vel: [st.me.vx, st.me.vy, st.me.vz],
                floor: st.me.ground ? st.me.y : st.me.y - 1,
              },
            },
          );
        } else if (st.ninja) {
          // The ninja's own weapons (the user, 2026-11-30), in the gun's grip.
          // The weapons he throws in the fist's own hold (ninja/grip.ts), the yumi in the gun's.
          const nk = sided ? 4 : kind;
          const [at, ax] =
            nk >= 2
              ? kit.ninja.gripOf(nk, s.pos[J.HAND_R], s.rot[J.HAND_R])
              : [
                  gunGrip(s.pos[J.HAND_R], s.rot[J.HAND_R]),
                  gunAxes(s.rot[J.HAND_R]) as [Vec3, Vec3, Vec3],
                ];
          if (nk == 2) {
            // Less in hand it is under the view, on its way to the katana's grip or back.
            if (st.hook && st.hold > HOOK_IN) {
              kit.ninja.drawHook(
                out,
                s,
                st.hook.beat,
                2,
                st.hook.turn,
                st.hook.lean,
                hookIn(st.me!),
              );
            }
          } else {
            kit.ninja.heldNinja(out, at, ax, nk, st.me, 2, st.bow, thrown, st.clock);
          }
        } else if (st.hunter && kind === 0 && !sided) {
          // In close detail (lod 2): the round scope and the lit buttons (harpoonFine()).
          kit.hunter.drawHarpoon(
            out,
            2,
            gunGrip(s.pos[J.HAND_R], s.rot[J.HAND_R]),
            gunAxes(s.rot[J.HAND_R]),
            HARPOON_VIEW,
            ease(st.harpoonDraw),
            !!st.me?.mag || sp >= 0,
            kit.hunter.harpoonFeed(sp),
            pieces,
            (HARPOON_GONE * st.harpoonShot) / HARPOON_OUT,
          );
        } else if (st.hunter && kind === 3 && (!st.discIn() || st.discHeld < DISC_DRAW.grab)) {
          // Thrown: the hand is empty until it comes back. So it is on its way to the belt.
        } else if (st.hunter && kind === 3) {
          // The armour's disc held by its hub (the user, 2026-11-23): the palm on the hub, the
          // fingers over its face between the blades; its face along the back of the hand
          // (gunAxes()' right), the disc beyond the palm.
          const q = s.rot[J.HAND_R];
          const [ax, up, fwd] = gunAxes(q);
          const at = gunGrip(s.pos[J.HAND_R], q).map(
            (c, i) => c + fwd[i] * DISC_HOLD[0] - ax[i] * DISC_HOLD[1],
          ) as Vec3;
          kit.hunter.drawDisc(out, at, fwd, up, ax, 1, kit.hunter.discOpen(st.discHeld));
        } else if (!(st.hunter && rail)) {
          // The flak shotgun and the rocket launcher in their close detail (lod 2), from the store;
          // they have no light to boot.
          const fk = kind >= 4;
          held(
            out,
            s.pos[J.HAND_R],
            s.rot[J.HAND_R],
            fk ? 2 : 1,
            clamp(st.hold * GROW - GROW_LATE),
            kind == 5
              ? (st.me!.rockets ?? 0)
              : kind == 3
                ? st.me!.clip
                : rail
                  ? charge(st.me!.cap ?? 0)
                  : mag,
            level,
            kind,
            st.clock,
            {
              // Dark from when the old one comes out until the new one is in, the gun's counter
              // dark with it; then the thumb presses the button on its side and the gun boots: the
              // light comes on, and the counter fades in with the boot's whine.
              light: fk
                ? 1
                : sp < 0
                  ? power(on, kind ? undefined : GUN_ON.lit)
                  : 1 - ease(span(sp, DARK_FROM, DARK_TO)),
              swap: sp,
              empty: !fk && !(kind == 3 ? st.me?.clip : rail ? st.me?.cap : mag),
              screen:
                sp < 0 ? span(on, GUN_ON.from, GUN_ON.up) : 1 - ease(span(sp, DARK_FROM, DARK_TO)),
              digits: sp < 0 && on >= GUN_ON.digits,
              press:
                sp < 0 && kind != 2 && !fk ? span(poke(st.since, st.pressOf(kind)), PRESSED, 1) : 0,
              tune: rail && sp < 0 ? tune(st.since, st.pressOf(2)) : 0,
              nades: kind == 3 ? (st.me?.nades ?? 0) : undefined,
              id: st.me?.id,
              floor: st.me?.ground ? st.me.y : undefined,
              vel: st.me && [st.me.vx, st.me.vy, st.me.vz],
              carry: st.carried,
              cells: st.me && cellsOf(st.me),
              heat: (st.me?.heat ?? 0) / HEAT_MAX,
              hot: st.me?.hot,
              zap: rail ? strainOf(!!st.me?.zapping, st.held, (st.me?.heat ?? 0) / HEAT_MAX) : 0,
              flak: st.me?.flak,
              drum: st.me && kind == 5 ? cycleOf(st.me) : undefined,
              skin: st.hunter && sided,
              // The plasma pistol's screen shows the shots left beside its battery's.
              spare: !kind && st.me ? Math.max(0, st.me.ammo - (mag ?? 0)) : undefined,
              // The Hunter's pistol is drawn from the store, worn (its scuffs on its own frame).
              list: (st.hunter && sided) || fk ? pieces : undefined,
            },
          );
          if (kind == 4 && st.loosed < BLAZE.life) {
            const ax = gunAxes(s.rot[J.HAND_R], 4);
            const [n, left] = [st.me!.power ?? 1, st.me!.shells];
            const m = tip(gunGrip(s.pos[J.HAND_R], s.rot[J.HAND_R], 4), ax, 4);
            const x = n > 1 ? 0 : FLAK_MUZZLES[+!!left][0];
            const at = m.map((c, i) => c + ax[0][i] * x) as Vec3;
            blaze(out, at, basis(yaw, pitch, roll), st.loosed, n);
          }
        }
      }
      if (st.hunter) {
        // The housing stays on the bracer; the blades slide out of it each time they are taken
        // (the user, 2026-11-24: not only the first), once the arm is up, in time with their
        // sound (combat.ts, shing()), and back in.
        wristHousing(out, s.pos[J.HAND_R], s.rot[J.FOREARM_R], 1, pieces);
        // The wrist laser beside it, once found on a rack.
        if ((st.me?.flak ?? -1) >= 0) {
          for (const [key, vertices, at, q] of kit.hunter.repeaterPieces(
            s.pos[J.HAND_R],
            s.rot[J.FOREARM_R],
            2,
            st.raised,
            st.repeating ? st.loosed : Infinity,
          )) {
            placeRigid(out, key, vertices, q, at, pieces);
          }
        }
        const extended = st.me?.wield
          ? ease(clamp((st.since - pressAt(1)) / BLADE_EXTEND))
          : Math.min(
              clamp(st.grasp * GROW - GROW_LATE),
              st.repeating ? 1 - ease(st.since / SHEATHE.slide) : 1,
            );
        if (extended > BLADES_OUT) {
          // A glory kill slides them out farther (glory/steel.ts).
          const slid = extended * (1 + ((st.laid?.long ?? 1) - 1) / 0.92);
          wristBlades(out, s.pos[J.HAND_R], s.rot[J.FOREARM_R], 1, slid, pieces);
        }
      }
      const mine = !st.ninja && !st.xeno && !st.hunter;
      if (mine && st.sabre) {
        // The marine's sabre, its bracelet on his arm whether it is in hand or not, and the shield (gladius/).
        const over = suit && cover & COVER.ARMS ? 'plate' : 'sleeve';
        wornBracelet(out, s.pos[J.HAND_L], s.rot[J.FOREARM_L], 2, over);
        shieldOut(out, s, st.bout, 0, over);
        if (st.bout?.hilt) {
          sabre(out, s, st.bout.blade, 0, st.laid?.lean);
        }
      }
      if (st.grasp > IN_HAND) {
        if (!st.hunter && !mine) {
          sword(
            out,
            s.pos[J.HAND_R],
            s.rot[J.HAND_R],
            1,
            st.clock,
            clamp(st.grasp * GROW - GROW_LATE),
            // The thumb presses the button on the hilt and the blade lights up, all of it: it is no
            // light saber (the user, 2026-11-09).
            power(st.since - Math.max(st.pressOf(1), 0), BLADE_LIGHT),
            span(poke(st.since, st.pressOf(1)), PRESSED, 1),
          );
        }
      }
      const at = (by: typeof s): Blade => {
        const [a, b] = st.hunter
          ? wristEnds(by.pos[J.HAND_R], by.rot[J.FOREARM_R])
          : ends(by.pos[J.HAND_R], by.rot[J.HAND_R]);
        return [a, b];
      };
      // The parry's sweep leaves a streak like a cut's.
      const [share, sweep] = stroking(st.me?.cut ?? 0, st.prog, st.parry, st.flow);
      const cuts = sweep && share === st.prog;
      st.trail.mark(
        ...at(s),
        share,
        st.grasp > STREAK ? sweep : undefined,
        cuts
          ? p => {
              const now = st.prog;
              st.prog = p;
              const by = pose(eye, yaw, pitch, roll) ?? s;
              st.prog = now;
              return at(by);
            }
          : undefined,
      );
      st.trail.draw(out);
    }
  };
