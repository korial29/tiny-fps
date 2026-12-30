import { ROLE } from '../../shared/kit';
import { KIND } from '../../shared/survival/crawler/data';
import { kindOf } from '../survival/crawler/kin';
import { LIMB } from '../../shared/types';
import { armor } from '../armor/wear';
import { COVER } from '../armor/regions/types';
import { rankedOf } from '../armor/rank/pieces';
import { smokes } from './cigar';
import { inv } from '../body/constants';
import { clothOf, lighten, liveryOf } from '../deathmatch/livery';
import { dashing, strain } from '../face/expression';
import { toneFor } from '../face/features';
import { flesh, hoodOf } from '../render/flesh';
import { handOf } from '../gun/reload';
import { STYLE, styleOf } from '../hair/constants';

import { CANNON_MUZZLE } from '../hunter/constants';
import { repaint } from '../hunter/paint';
import type { Blade } from '../katana/trail';
import { streak } from './streak';
import { piece, placed } from '../ragdoll/limbs';
import { add, basis } from '../mesh';
import type { Vec3 } from '../mesh';

import { pouch } from './pouch';
import { JOINT as J, axis, mul, slerp, turn } from '../rig';
import type { Quat } from '../rig';
import { REGION, beardOf, eyesOf, hairOf, palette, tressOf } from '../skin/head';
import { body, capOf, skin, skins as built } from '../skin/pose';
import { cut, trunk } from '../skin/severed';
import { gash } from '../skin/gash';
import type { Skin } from '../skin/lofts';
import { ID, ORIGIN, mesh } from '../render/store';
import type { Pieces } from '../render/store';
import type { Out } from '../verts';
import { RAW } from './common';
import { STUMP_X } from './data/common';
import { dissolve, driving, fried, streaks } from './grasp';
import { ease } from '../shape/ease';
import {
  cannonOf,
  hunterAt,
  hunterKey,
  hunterPieces,
  hunterTrail,
  placeHunterPart,
  growing,
} from './hunter';
import { talonsOf } from './talons';
import type { HunterLod } from './hunter';
import { HURT, MAD, WATCH } from './runner';
import { stance } from './stance';
import { pool } from '../survival/acid';
import type { Dress, Runner } from './types';
import { armed, strewn } from './arms';
import { aside } from './aside';
import { gear } from './gear';
import { face, ofLimb } from './maimed';
import { gloves, ninjaHands, ninjaKote, xenoHands } from './hands';
import { chitin, dome, hideOf, lostOf } from './xeno';
import { BOOT } from './data/draw';
import { CLOTH, SLATE } from '../ninja/data/mask';
import { DISC_DRAW } from '../hunter/data/disc';
import { NAPE } from '../hunter/data/hair';
import { seedOf } from '../ready/trunk';
import { CHITIN_X } from '../xeno/data/common';
import { kit } from '../classes/kit';
import { glory } from '../glory/kit';
import { worn } from './shinobi';
import { restless } from '../ready/coil';
import { isDictator, throned } from '../dictator/state';
import { LIVERY, RANKED, robe } from '../dictator/look';
import { mirthOf } from '../dictator/laugh';
import { faceOf } from '../dictator/acts';
import { halted } from './halt';
import { TONE } from '../dictator/data';
import { regalia } from '../dictator/draw';
import { jarlOf } from '../jarl/state';
import { jarlKit } from '../jarl/kit';
import { dreadOf } from '../dread/state';
import { dreadKit } from '../dread/kit';
import { kazeOf, shrineOf } from '../kaze/state';
import { kazeKit } from '../kaze/kit';
import { cavesKit } from '../caves/kit';
import { isGuard } from '../guards/state';

/** Draws the runner and gives back its solved skeleton, or nothing once a bolt has burnt it away. */
export const soldier = (
  out: Out,
  r: Runner,
  color: number[],
  lod = 1,
  helmets = false,
  armored = helmets,
  /** The frame's pieces of the store: the rigid ones go there (store.ts), but on one coming apart. */
  list?: Pieces,
) => {
  const { p } = r;
  const k = fried(p);
  if (k >= 1) {
    return;
  }
  // A body coming apart stays posed by the shader, which burns it away (Fz, dissolve()): skinned
  // on the CPU, it cost 5 to 75 ms a frame for the bolt's 0.9 s.
  const [gpu, n0] = [list, list?.length ?? 0];
  /** A rigid piece on a joint: into `out`, or made once at the origin into the store and placed there, `scale` its size. */
  const rigid = (
    key: string,
    at: Vec3,
    q: Quat,
    make: (o: Out, at: Vec3, q: Quat) => void,
    scale = 1,
    /** Armour: worn (Draw.w). */
    w = false,
    /** Too fine for a shadow (Draw.s). */
    thin = false,
    /** Armour gilt on a champion (Draw.g); drawn in the stream, its floats go to `r.gilt`. */
    g = false,
  ) => {
    if (gpu) {
      gpu.push({
        m: mesh(key, o => make(o, ORIGIN, ID)),
        q,
        t: at,
        k: scale,
        w,
        s: thin,
        g: g || undefined,
      });
    } else {
      const from = out.length;
      make(out, at, q);
      if (g) {
        r.gilt?.push(from, out.length);
      }
    }
  };
  r.tip = undefined;
  if (r.gilt) {
    r.gilt.length = 0;
  }
  const [build, picked] = [r.build ?? 0, r.look];
  // The ninja (the user, 2026-11-12): a tight suit, slate since 2026-12-25 (black before), his team's colour on its side stripes and
  // its belt, a hood and a guard over the mouth; an armour of his own (2026-11-13): armor.ts's
  // `alone` plates, and the shoulder pads and collar of pads.ts.
  const ninja = picked?.role === ROLE.NINJA;
  const isHunter = picked?.role === ROLE.HUNTER;
  // The xeno: a body of its own (beast() in skin.ts, xeno.ts) in black chitin, a glowing line
  // down its spine in the team's colour; no armour, hair or helmet.
  const xeno = picked?.role === ROLE.XENO;
  helmets &&= !xeno && !isHunter;
  // The Dictator (dictator/, the conquest's boss): the marine's body in his own robes and colours.
  const dictator = isDictator(p.id) && !ninja && !xeno && !isHunter;
  // A guard of the Dictator's (guards/, the caves): the marine's body in black plates, his outfit over them.
  const guard =
    isGuard(p.id) && !picked?.role && !build && !helmets && !dictator ? cavesKit.guard : undefined;
  // In a ranked room the marine wears his rank's pieces alone (the user, 2026-12-17): the plates
  // they bring (COVER), the bells with the shoulder pads; without a plate, the jacket of a map with
  // no armour. The astronaut keeps his space suit and helmet.
  const ranked = xeno
    ? undefined
    : dictator
      ? RANKED
      : guard
        ? guard.ranked
        : rankedOf(picked?.rank);
  const cover = ranked?.cover ?? COVER.ALL;
  armored &&= !!(cover & ~COVER.HEAD) || helmets;
  armored ||= !!guard;
  const plated = armored && !xeno && !isHunter;
  armored &&= !ninja && !xeno && !isHunter;
  const cloth = clothOf(color, picked?.role);
  const livery = dictator ? LIVERY : guard ? guard.livery : liveryOf(cloth, picked?.role, helmets);
  const colors = palette(
    ninja ? SLATE : xeno ? CLOTH : cloth,
    xeno ? CHITIN_X : build ? tressOf(p.id, picked) : hairOf(p.id, picked),
    eyesOf(p.id, picked),
    armored,
    xeno ? CHITIN_X : dictator ? TONE : toneFor(p.id, picked),
    build || xeno ? 0 : beardOf(p.id),
    !!build,
  );
  // Without plates, the marine's combat uniform (fatigues/, the user, 2026-12-21).
  const uniform = !armored && !ninja && !xeno && !isHunter && !dictator && !helmets;
  if (uniform) {
    kit.fatigues.dye(colors);
    lighten(colors, cloth);
  }
  if (dictator) {
    robe(colors);
  }
  guard?.dye(colors, r);
  if (xeno) {
    const { PANTS, UPPER, GLOVE, JACKET, TRIM, SOLE, FLESH, CAP, STRIPE, BELT } = REGION;
    // BELT: its spine up the back, the tail's smooth black (backOf() in xeno.ts).
    for (const k of [PANTS, UPPER, GLOVE, JACKET, SOLE, BELT]) {
      colors[k] = CHITIN_X;
    }
    // The pipes up its neck are its skin's (backOf() in xeno.ts).
    [colors[TRIM], colors[FLESH], colors[CAP], colors[STRIPE]] = [
      CHITIN_X,
      CHITIN_X,
      livery.stump,
      CHITIN_X,
    ];
  }
  if (ninja) {
    const { PANTS, UPPER, GLOVE, STRIPE, BELT } = REGION;
    [colors[PANTS], colors[GLOVE]] = [SLATE, BOOT];
    // His boots: black cloth a shade over the suit's (the user, 2026-11-17), the sole darker.
    [colors[UPPER], colors[REGION.SOLE]] = [BOOT, BOOT.map(c => c * 0.25)];
    // His belt is cut in a V by armor() (BELT in armor.ts), the skin's under it black; the suit's
    // stripes black as it (the user, 2026-11-28: they were his team's colour, his mask is now).
    [colors[STRIPE], colors[BELT]] = [SLATE, SLATE];
    kit.ninja.garb.dye(colors);
  }
  if (build && styleOf(p.id, picked) == STYLE.UNDERCUT) {
    // A shaved side: the scalp's hair is stubble, the skin showing through it.
    colors[4] = colors[4].map((v, i) => v * 0.5 + colors[3][i] * 0.42);
  }
  // The armour: white in space, else in the team's colour; in deathmatch, the player's.
  const { plate, accent, breast } = livery;
  const marine = plated && !ninja && !helmets;
  const posed = stance(r);
  const { sink, yaw, carry } = posed;
  // Held still at an own melee blow's impact (halt.ts).
  const s = halted(r, posed.s, p);
  r.s = s;
  // His face: a wince when hit, a grimace down, a shout in a cut or a dash, effort in a sprint or a
  // climb, focus aiming, a grin; the eyes on his aim from where the head points.
  // The head on the runner he looks at, as far as it turns; the eyes on him, or on the aim.
  const [hx, hy, hz] = s.pos[J.HEAD];
  const seen = r.viewer ?? r.watch;
  const to = seen && turn(inv(s.rot[J.HEAD]), [seen[0] - hx, seen[1] - hy, seen[2] - hz]);
  const want = to
    ? [Math.atan2(to[0], -to[2]), Math.atan2(to[1], Math.hypot(to[0], to[2]))].map((a, i) =>
        Math.min(Math.max(a, -WATCH.turn[i]), WATCH.turn[i]),
      )
    : [0, 0];
  if (r.viewer) {
    // Now and then at something past the viewer (hunter/regard.ts), then back.
    kit.hunter.regard(r.t, seedOf(p.id)).forEach((a, i) => (want[i] += a));
  }
  const near = 1 - Math.exp(-r.dt * WATCH.rate);
  r.gaze = (r.gaze ?? [0, 0]).map((a, i) => a + (want[i] - a) * near);
  if (Math.hypot(...r.gaze) > 1e-4) {
    const to = (g: number[]) =>
      mul(s.rot[J.HEAD], mul(axis([0, 1, 0], -g[0]), axis([1, 0, 0], g[1])));
    if (r.viewer) {
      // The bare neck takes its share of the turn from the chest, a little after the head.
      const lag = 1 - Math.exp(-r.dt * NAPE.rate);
      r.nape = (r.nape ?? r.gaze).map((a, i) => a + (r.gaze![i] - a) * lag);
      s.rot[J.NECK] = slerp(s.rot[J.CHEST], to(r.nape), NAPE.share);
    }
    s.rot[J.HEAD] = to(r.gaze);
  }
  if (r.acted) {
    // Before his eyes are turned: they stay on what he looks at.
    const [up, right, tip] = r.acted.nod;
    s.rot[J.HEAD] = mul(
      s.rot[J.HEAD],
      mul(axis([0, 1, 0], -right), mul(axis([1, 0, 0], up), axis([0, 0, 1], tip))),
    );
  }
  const look = turn(
    inv(s.rot[J.HEAD]),
    seen ? [seen[0] - hx, seen[1] - hy, seen[2] - hz] : basis(p.yaw, p.pitch)[2],
  );
  // Beaten down he is in pain, up again he roars (dictator/acts/).
  const [pain, roar] = r.deed ? faceOf(r.deed) : [0, 0];
  r.face.update(r.dt, {
    down: p.down > 0,
    stare: +!!glory.snapped?.(r.glory),
    hurt: Math.max(r.hurt / HURT, pain),
    effort: Math.max(strain(p), r.clinch?.w ?? 0),
    focus: Math.max(r.aim, +!!p.charge),
    bite: smokes({
      ...{ lod, build, helmets, ninja, xeno, isHunter, down: p.down > 0, dictator },
      noCigar: r.noCigar || !!guard || !!glory.spat?.(r.glory),
    }),
    shout: Math.max(+(r.prog >= 0 || dashing(p) || !!r.mount), roar, glory.crying?.(r.glory) ?? 0),
    // On his throne he laughs, wider in each burst (dictator/laugh.ts).
    grin: dictator && throned(p.id) ? mirthOf(r.t) : +(r.grin > 0),
    anger: Math.max(Math.min((2 * r.mad) / MAD, 1), roar),
    gx: Math.atan2(look[0], -look[2]),
    gy: Math.atan2(look[1], Math.hypot(look[0], look[2])),
    acted: r.acted,
  });
  r.dt = 0;
  // A guard's blade is his halberd, drawn with his outfit (guards/draw.ts).
  const blade = p.wield && !p.halberd && (!p.down || !!r.loose) && !driving(r);
  /**
   * The skin `sk` in the pose `at` with the face `face`, the armour cut out of it and the ninja's
   * hood of the build `hood`: posed by the shader (flesh.ts), or drawn into `out`.
   */
  const clad = (
    sk: Skin,
    face?: ArrayLike<number>,
    hood?: number,
    at = s,
    armour = plated || ninja,
    /** The same skin a level under, for its near shadow (flesh()). */
    under?: Skin,
  ) => {
    const [from, n0] = [out.length, gpu?.length ?? 0];
    if (gpu) {
      flesh(
        gpu,
        sk,
        at,
        colors,
        face,
        armour
          ? {
              fine: lod > 2,
              plate,
              accent,
              ninja,
              bare: !plated,
              astro: helmets && !ninja,
              breast,
              cover,
            }
          : undefined,
        hood,
        p.id,
        xeno,
        ninja,
        under,
      );
      // The armour's plates are worn, and gilt on a champion; the Dictator's and his guards' burnished, unscratched
      // (their light scratches read as noise on his near black plates).
      gpu.forEach(
        (d, i) => i >= n0 && d.f?.kind == 2 && ((d.w = !dictator && !guard), (d.g = true)),
      );
      return;
    }
    skin(out, sk, at, colors, face);
    if (hood !== undefined) {
      // The hood painted on the head, the face under the guard pressed in; its opening where the
      // shader's is (flesh.ts), worked out at rest, with a face.
      const bare = face ? hoodOf(sk, hood, face)[0] : undefined;
      kit.ninja.dress(out, from, sk, s.pos[J.HEAD], s.rot[J.HEAD], hood, bare);
    }
    // The armour, cut out of the skin just drawn.
    // Out of the ninja's body under his clothes, which hide some of it: drawn aside for that.
    if (armour) {
      const under = ninja ? kit.ninja.garb.under(sk) : sk;
      const plates = (o: Out, first: number) =>
        armor(
          o,
          first,
          under,
          lod > 2,
          plate,
          ninja,
          accent,
          !plated,
          undefined,
          helmets && !ninja,
          breast,
          cover,
        );
      if (under === sk) {
        plates(out, from);
      } else {
        aside(out, under, at, colors, face, plates);
      }
    }
  };
  // What the pieces drawn on the body need (hands.ts, gear.ts, arms.ts).
  const d: Dress = {
    out,
    r,
    s,
    top: r.cut?.limb !== LIMB.HEAD ? s : r.cut.prize && placed(r.cut, sink),
    colors,
    lod,
    gpu,
    rigid,
    k,
    color: cloth,
    build,
    picked,
    ninja,
    xeno,
    isHunter,
    helmets,
    plated,
    armored,
    plate,
    livery,
    marine,
    ranked,
    cover,
    blade,
    carry,
    dictator,
    guarded: !!guard,
  };
  // The Jarl (jarl/, the boss of the Krigare capital): a body of his own on the runner's pose.
  const jarl = jarlOf(p.id);
  if (jarl && jarlKit.draw) {
    jarlKit.draw(d, jarl, yaw);
    return s;
  }
  // The Dreadnought (dread/, the boss of the Terran capital): a machine on joints of its own.
  const dread = dreadOf(p.id);
  if (dread && dreadKit.draw) {
    dreadKit.draw(d, dread, yaw);
    return s;
  }
  // Kazehime (kaze/, the boss of the Hyoko capital), on joints of her own, and her shrines, no soldiers at all.
  const goddess = kazeOf(p.id);
  if (goddess && kazeKit.draw) {
    kazeKit.draw(d, goddess, yaw);
    return s;
  }
  const altar = shrineOf(p.id);
  if (altar !== undefined && kazeKit.shrine) {
    kazeKit.shrine(d, altar, yaw);
    return s;
  }
  // A shred (limbs.ts): the trunk alone, every piece's stump where it is on it. Torn, not cauterized.
  const cuts = r.cut && (r.rest ? [r.cut, ...r.rest] : [r.cut]);
  if (r.cut && cuts && !xeno && !isHunter) {
    const dressed = uniform ? kit.fatigues : ninja ? kit.ninja.garb : undefined;
    const halves = dressed?.cut ?? cut;
    const cs = r.rest ? (dressed?.trunk ?? trunk)(lod, build) : halves(lod, r.cut.limb, build)[0];
    if (r.cut.eaten || r.cut.raw || r.rest) {
      colors[REGION.CAP] = RAW;
    }
    // Posed by the shader as the whole body is: on the CPU, the skin of a body lying cut close by
    // took some 20 ms a frame.
    clad(cs, r.face.w);
    for (const c of cuts) {
      c.at = capOf(r.rest ? halves(lod, c.limb, build)[1] : cs, s);
    }
    if (ninja) {
      worn(d);
      ninjaKote(d, j => cuts.some(c => ofLimb(j, c.limb)));
    }
    for (const c of cuts) {
      if (!c.eaten) {
        piece(
          out,
          c,
          colors,
          lod,
          sink,
          r.face.w,
          armored,
          gpu && ((sk, at) => clad(sk, r.face.w, undefined, at, false)),
          halves(lod, c.limb, c.b)[1],
        );
      }
    }
    // A shred's hands went with its arms.
    if (!r.rest) {
      gloves(
        out,
        r,
        s,
        colors,
        lod,
        armored,
        r.cut.limb,
        marine,
        kindOf(p.id) === KIND.ZOMBIE && 'talon',
      );
    }
  } else {
    const from = out.length;
    if (isHunter) {
      // His own bones carried by the runner's animated skeleton (hunterPose()), one rigid piece
      // on each: the gait, the blade's cuts and the falls move him as they move the marine.
      const detail = Math.min(lod, 1) as HunterLod;
      const joints = kit.hunter.hunterPose(s.pos, s.rot, [p.x, p.y, p.z], yaw, hunterAt);
      // The conquest's character picture alone shows him without his helmet (Look.bare).
      const bare = !!picked?.bare;
      // A zombie's talons on his own hands (hunter(), body/glove.ts 'hide-talon').
      const rig = hunterPieces(detail, kindOf(p.id) === KIND.ZOMBIE, cover, bare);
      r.gilt ??= [];
      const own = { ...s, pos: joints };
      /** His pieces and bands on the joints that `has` takes, in the pose `at`. */
      const put = (at: Pick<typeof s, 'pos' | 'rot'>, has: (joint: number) => boolean) => {
        for (const band of rig.bands) {
          if (!has(band.a)) {
            continue;
          }
          const start = out.length;
          kit.hunter.blendHunter(out, band, at.pos, at.rot);
          if (livery.hunter && band.painted) {
            repaint(out, start, band.painted, livery.hunter);
          }
          if (band.gilt) {
            r.gilt!.push(start, out.length);
          }
        }
        if (rig.life && has(J.HEAD)) {
          // The locks hung, and the bare head's lids.
          const { hair, eyes, shut } = rig.life;
          const seed = seedOf(p.id);
          if (hair && at !== own) {
            // A head off its body: as sculpted.
            placeHunterPart(out, hair.vertices, at.pos[J.HEAD], at.rot[J.HEAD]);
          } else if (hair) {
            r.hair = kit.hunter.swung(hair, at.rot, r.hair, r.t, seed, [p.vx, p.vy, p.vz]);
            kit.hunter.drawHair(out, hair, at.pos, at.rot, r.hair);
          }
          if (eyes && shut) {
            const open = growing(eyes, shut, kit.hunter.lids(r.t, seed));
            placeHunterPart(out, open, at.pos[J.HEAD], at.rot[J.HEAD]);
          }
        }
        const hung =
          rig.skirt && has(J.PELVIS)
            ? kit.hunter.stripTurns(
                rig.skirt.strips,
                rig.skirt.thighs,
                at.rot,
                r.t,
                at === own ? r.skirt : undefined,
              )
            : undefined;
        if (at === own) {
          r.skirt = hung;
        }
        for (const piece of rig.pieces) {
          // A weapon in hand is drawn there, not where it is carried; one he has not found on a rack
          // is not on him at all (the user, 2026-11-26): the harpoon, the disc, the shoulder cannon.
          // Fallen out of a hand the twist left whole, the harpoon stays at his feet (loose.ts).
          if (
            !has(piece.joint) ||
            (piece.harpoon && (p.ammo < 0 || (!p.sided && (handOf(p) === 0 || strewn(r))))) ||
            (piece.disc &&
              ((p.rifle ?? -1) < 0 || (p.rifled && r.disc >= DISC_DRAW.grab) || !!p.clip)) ||
            (piece.cannon && (p.rail ?? -1) < 0)
          ) {
            continue;
          }
          if (piece.cannon) {
            const [hinge, q] = cannonOf(at.pos[J.CHEST], at.rot[J.CHEST], p, r.cannon);
            rigid(
              hunterKey(detail, piece, cover, bare),
              hinge,
              q,
              (o, position, rotation) => placeHunterPart(o, piece.vertices, position, rotation),
              1,
              true,
            );
            // Its shots are seen to leave from its muzzle (combat.ts gun()).
            if (r.cannon > 0) {
              const m = add(hinge, turn(q, CANNON_MUZZLE));
              r.tip = [m[0] - p.x, m[1] - p.y, m[2] - p.z];
            }
            continue;
          }
          if (piece.blades && r.sheath) {
            // On their way into the bracer or out of it; in it, there is nothing to see.
            if (r.sheath < 1) {
              kit.hunter.slideBlades(out, at.pos, at.rot, detail, 1 - 0.92 * ease(r.sheath));
            }
            continue;
          }
          // A strip under the belt hangs on its hinge, swung out of a thigh's way (stripTurns());
          // a knee cap rides on the bent knee.
          const [on, q] =
            piece.strip && hung
              ? kit.hunter.stripSwing(piece.strip, at.pos[J.PELVIS], at.rot[J.PELVIS], hung)
              : piece.knee
                ? kit.hunter.kneeCap(piece.joint, at.pos, at.rot)
                : [at.pos[piece.joint], at.rot[piece.joint]];
          const start = out.length;
          const long = talonsOf(r);
          if (piece.stub && long < 1) {
            // A rising zombie's talons: grown frame by frame, no mesh made for it.
            placeHunterPart(out, growing(piece.stub, piece.vertices, long), on, q);
            continue;
          }
          rigid(
            hunterKey(detail, piece, cover, bare),
            on,
            q,
            (o, position, rotation) => placeHunterPart(o, piece.vertices, position, rotation),
            1,
            true,
            piece.thin,
            piece.gilt,
          );
          if (livery.hunter && piece.painted) {
            if (gpu) {
              gpu[gpu.length - 1].c = { rgb: livery.hunter, run: piece.painted };
            } else {
              repaint(out, start, piece.painted, livery.hunter);
            }
          }
        }
      };
      // His wrist laser on the right forearm, once found on a rack.
      if ((p.flak ?? -1) >= 0 && !cuts?.some(c => ofLimb(J.FOREARM_R, c.limb))) {
        const [hand, q] = [joints[J.HAND_R], s.rot[J.FOREARM_R]];
        for (const [key, vertices, at, turned] of kit.hunter.repeaterPieces(
          hand,
          q,
          lod > 2 ? 2 : detail,
          r.laser,
          r.repeating ? r.since : Infinity,
        )) {
          rigid(
            key,
            at,
            turned,
            (o, position, rotation) => placeHunterPart(o, vertices, position, rotation),
            1,
            true,
          );
        }
        if (r.repeating) {
          const up = r.fired;
          const [at, by] = up
            ? [
                kit.hunter.hunterPose(up[0], up[1], [p.x, p.y, p.z], yaw)[J.HAND_R],
                up[1][J.FOREARM_R],
              ]
            : [hand, q];
          const m = kit.hunter.repeaterMuzzle(at, by, r.laser);
          r.tip = [m[0] - p.x, m[1] - p.y, m[2] - p.z];
        }
      }
      // Less the limbs cut off (limbs.ts), each cut closed by a face; the limbs lie where they fell.
      put(own, j => !cuts?.some(c => ofLimb(j, c.limb)));
      for (const c of cuts ?? []) {
        const color = c.eaten || c.raw || r.rest ? RAW : colors[REGION.CAP];
        c.at = face(out, c.limb, own, color);
        if (!c.eaten) {
          const lying = placed(c, sink);
          put(lying, j => ofLimb(j, c.limb));
          face(out, c.limb, lying, color, true);
        }
      }
      const slid = (r.glory?.killer && glory.slid?.(r.glory)) || 1;
      if (slid > 1) {
        // A glory kill's blades slide out farther than a fight's, which are part of his arm.
        kit.hunter.slideBlades(out, joints, s.rot, detail, slid);
      }
      if (blade && !p.down) {
        const at = (by: typeof s) => {
          const own =
            by === s ? joints : kit.hunter.hunterPose(by.pos, by.rot, [p.x, p.y, p.z], yaw);
          return hunterTrail.map(e => add(own[J.FOREARM_R], turn(by.rot[J.FOREARM_R], e))) as Blade;
        };
        streak(r, s, at, !!r.halt);
      }
    } else {
      // A xeno with a limb burst (limbs.ts): its skin without it, the stump glowing; raw where steel took
      // its head for a trophy, dull once an arm of the living one is off (arm.ts).
      if (xeno && (r.cut?.raw || r.arm)) {
        colors[REGION.CAP] = r.cut?.raw ? RAW : STUMP_X;
      }
      const skins = xeno
        ? hideOf(r, lod)
        : [
            uniform
              ? kit.fatigues.body(lod, build)
              : ninja
                ? kit.ninja.garb.body(lod, build)
                : body(lod, build),
          ];
      // Under a helmet's dark visor no face shows: its channels are not worth their time.
      const face = helmets || xeno ? undefined : r.face.w;
      const dressed = uniform ? kit.fatigues : ninja ? kit.ninja.garb : undefined;
      const low =
        lod > 2 && !xeno ? (dressed ? dressed.made(1, build) : built[1 + 4 * build]) : undefined;
      for (const sk of skins) {
        clad(sk, face, ninja && !helmets ? build : undefined, s, plated || ninja, low);
      }
      if (xeno && r.arm) {
        r.arm.at = capOf(gash(lod, r.arm.limb)[1], s);
      }
      for (const c of (xeno && cuts) || []) {
        c.at = capOf(gash(lod, c.limb)[1], s);
        if (c.prize) {
          // Its head, a trophy in its killer's hand (glory/trophy.ts).
          const own =
            gpu && ((sk: Skin, at: typeof s) => clad(sk, undefined, undefined, at, false));
          piece(out, c, colors, lod, sink, undefined, false, own, gash(lod, c.limb)[1]);
        }
      }
    }
    if (xeno && r.pool !== undefined) {
      pool(out, p, r.pool);
    }
    if (xeno) {
      // Bent by the shader into the store's list (bend.ts), else swept on the CPU.
      const run = Math.min(Math.hypot(p.vx, p.vz) / 18, 1);
      const rested = restless(kit.xeno.lashOf(p, r.t), r);
      const hang = r.fours?.hang?.lash(rested) ?? rested;
      const own =
        r.maul === undefined || p.swing ? hang : kit.xeno.trailing(hang, r.maul, r.fate ?? 0);
      const lash = glory.trail?.(own, r.glory) ?? own;
      if (gpu) {
        kit.xeno.bent(gpu, s, r.t, run, lash, color, lod, r.fours?.weight, p, r.swim?.wave);
      } else {
        kit.xeno.tail(out, s, r.t, run, lash, color, lod, r.fours?.weight, p, r.swim?.wave);
      }
      chitin(
        s,
        lod,
        ({ key, make, thin }, at, q) => rigid(key, at, q, make, 1, false, thin),
        lostOf(r),
      );
      if (r.cut?.prize) {
        dome(
          placed(r.cut, sink),
          lod,
          ({ key, make, thin }, at, q) => rigid(key, at, q, make, 1, false, thin),
          true,
        );
      }
    } else if (!isHunter && !dictator && !ninja && !guard) {
      // Not on the ninja, who carries no gun with a battery: it came through his side panel.
      rigid('pouch', s.pos[J.PELVIS], s.rot[J.PELVIS], pouch);
    }
    if (ninja) {
      worn(d);
      ninjaKote(d);
    }
    if (xeno && lod) {
      xenoHands(d);
    } else if (ninja && lod) {
      ninjaHands(d);
    } else if (!isHunter) {
      // A zombie's talons grown out of his fingers (survival/crawler/).
      const talons = kindOf(p.id) === KIND.ZOMBIE ? 'talon' : xeno;
      // Under a guard's cuffs, no lit buttons.
      gloves(out, r, s, colors, lod, armored, LIMB.NONE, marine && !guard, talons);
    }
    if (k > 0) {
      dissolve(out, from, k);
    }
  }
  gear(d);
  if (dictator) {
    regalia(d, throned(p.id), yaw);
  }
  guard?.draw(d, sink);
  armed(d);
  if (r.dash > 0.15) {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const { x, y, z } = r.p;
    streaks(out, r, color, ([a, u, f]) => [x + a * c - f * s, y + u, z - a * s - f * c]);
  }
  for (let i = n0; k > 0 && gpu && i < gpu.length; i++) {
    gpu[i].z = k;
  }
  return s;
};
