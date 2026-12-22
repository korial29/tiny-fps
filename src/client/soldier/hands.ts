import { ROLE } from '../../shared/kit';
import { floored } from '../../shared/physics';
import { LIMB } from '../../shared/types';
import { SASH } from '../armor/regions/colours';
import { warmClaws } from '../body/claws';
import { RAKE } from '../body/fingers';
import type { Claws } from '../body/fingers';
import { KIND } from '../../shared/survival/crawler/data';
import { kindOf as kinOf } from '../survival/crawler/kin';
import { clawing, talonsOf } from './talons';
import { hands } from '../body/hands';
import { kindOf } from '../gun/kinds';
import { PLASMA_FIST } from '../gun/plasma/constants';
import { thumbTo } from '../gun/reload';
import type { Lod } from '../shape/cache';
import { placeRigid } from '../body/reach';

import { CHITIN, FORGED, STRIDE, TWILL, WEAVE } from '../mesh';
import type { Vec3 } from '../mesh';
import { ID, ORIGIN, mesh } from '../render/store';
import { CHITIN_X } from '../xeno/data/common';
import { JOINT as J } from '../rig';
import { rest, solve } from '../rig';
import type { Quat } from '../rig';
import { REGION } from '../skin/head';
import { room } from '../verts';
import type { Out } from '../verts';

import { driving } from './grasp';
import type { Runner } from './types';
import { handless, lostOf } from './xeno';
import type { Dress } from './types';
import { PADDED } from '../ninja/data/tekko';
import { DISC_SPREAD, DISC_HOOK } from '../hunter/data/disc';
import { kit } from '../classes/kit';

/**
 * The fingers' curl to a twentieth: a hand is built once a step and kept (hand() in glove.ts). Eased
 * freely, a dead man's hands going limp were built again every frame, 4 to 5 ms each for a second.
 */
const notch = (curl: number) => Math.round(curl * 20) / 20;

/**
 * The runner's hands on his wrists (hands() in body.ts), the fingers closed as r.curls says: none
 * far, where the skin's sleeves end in mittens; lighter near. A space suit's gloves cover the
 * fingertips. Not the hand of an arm a cut took off.
 */
export const gloves = (
  out: Out,
  r: Runner,
  s: ReturnType<typeof solve>,
  colors: number[][],
  lod: number,
  suit: boolean,
  limb: number = LIMB.NONE,
  lights = false,
  /** The xeno's claws, or a zombie's talons out of his fingers ('talon'). */
  claws: Claws = false,
) => {
  if (!lod) {
    return;
  }
  const { p } = r;
  const glove = colors[REGION.GLOVE];
  // The plasma pistol in his right hand (not the Hunter's pistol, a ninja's weapons or a
  // xeno's claws): the index on its trigger, the thumb along its left flank, as the own body.
  const role = r.look?.role;
  const plasma =
    !claws &&
    role !== ROLE.HUNTER &&
    role !== ROLE.NINJA &&
    !p.wield &&
    !p.fists &&
    kindOf(p) == 0 &&
    p.ammo >= 0 &&
    !p.down &&
    !floored(p) &&
    !driving(r) &&
    r.curls[1] > 0.85;
  hands(
    out,
    s,
    r.build ?? 0,
    // Round the plasma pistol's grip the hand opener, as the own body's (PLASMA_FIST).
    r.curls.map((c, i) =>
      notch(
        claws === 'talon'
          ? clawing(r, c, i)
          : claws
            ? Math.min(kit.xeno.spreadCurl(c, r.swipe), RAKE)
            : i && plasma
              ? PLASMA_FIST.curl
              : c,
      ),
    ),
    glove,
    suit ? glove : colors[REGION.FLESH],
    // The left thumb up the rifle's handguard; the marine's lit buttons on the wrists.
    {
      // The Hunter's disc (`rifled`) is in one hand: no left hand on a handguard.
      // The flak shotgun's fore-end lies in the same cup.
      cup: +(
        (!!p.rifled || !!p.flaked) &&
        r.look?.role !== ROLE.HUNTER &&
        !p.down &&
        !floored(p) &&
        !driving(r)
      ),
      lights,
      claws,
      talon: talonsOf(r),
      poke: plasma ? PLASMA_FIST.point : 0,
      push: plasma ? PLASMA_FIST.thumb : 0,
      to: plasma ? thumbTo(0) : undefined,
      spread: p.rifled && r.look?.role === ROLE.HUNTER ? DISC_SPREAD : 1,
      hook: p.rifled && r.look?.role === ROLE.HUNTER ? DISC_HOOK : 0,
    },
    lod < 3,
    limb == LIMB.ARM_L ? J.HAND_L : limb == LIMB.ARM_R ? J.HAND_R : -1,
  );
};

/** The store's key of the xeno's hand `i` (0 left, 1 right), `lite` near, closed `curl` (a notch). */
const xenoKey = (lite: boolean, i: number, curl: number) => `xeno hand ${lite} ${i} ${curl}`;

/** The xeno's hand `j` closed `curl`, in its chitin `glove`, made at `a` turned `q`: a piece of the store. */
const xenoHand = (
  o: Out,
  s: ReturnType<typeof solve>,
  j: number,
  curl: number,
  glove: number[],
  lite: boolean,
  a: Vec3,
  q: Quat,
) => {
  const at: ReturnType<typeof solve> = { ...s, pos: [], rot: [] };
  [at.pos[j], at.rot[j]] = [a, q];
  const from = o.length;
  hands(
    o,
    at,
    0,
    [curl, curl],
    glove,
    // Its fingertips in the same chitin, up to the claws.
    glove,
    { claws: true },
    lite,
    j == J.HAND_R ? J.HAND_L : J.HAND_R,
  );
  const v = room(o, 0);
  for (let n = from; n < o.length; n += STRIDE) {
    if (v[n + 8] == -1 && v[n + 6] == glove[0] && v[n + 9] == glove[2]) {
      v[n + 8] = CHITIN;
    }
  }
};

/** The xeno's hands, in its chitin: none for an arm a shot burst. */
export const xenoHands = (d: Dress) => {
  const { r, s, colors, lod, rigid } = d;
  // Its hands in its chitin (the user, 2026-11-17: the skin's texture on them): each a rigid
  // piece on its wrist, so the texture lies on the hand's own rest place and does not swim;
  // one a step of the fingers' curl, not one a frame.
  const glove = colors[REGION.GLOVE];
  for (const j of [J.HAND_L, J.HAND_R]) {
    if (handless(j, lostOf(r))) {
      continue;
    }
    const i = +(j == J.HAND_R);
    const curl = notch(Math.min(r.curls[i], RAKE));
    rigid(xenoKey(lod < 3, i, curl), s.pos[j], s.rot[j], (o, a, q) =>
      xenoHand(o, s, j, curl, glove, lod < 3, a, q),
    );
  }
};

/**
 * The xeno's hands at every step of their curl (notch(), up to RAKE), near (`lite`) or close,
 * made into the store at the renderer's warm-up (render/shots.ts warmSteps()). Built as they came, a
 * dying xeno's hands going limp made two new pieces a frame for half a second: some 2 ms a frame
 * close up, and once 44 ms when they grew the store past its room (render/buffers.ts sent it whole).
 * A piece depends on the hand, the level and the curl alone (its glove is always CHITIN_X).
 */
export const warmXenoHands = (lite: boolean) => {
  if (!lite) {
    // Its own hands in its own view (body/claws.ts), blended from these for the whole match.
    warmClaws();
  }
  const s = solve(rest([0, 0, 0], 0, 1));
  for (let k = 0; k <= Math.round(RAKE * 20); k++) {
    const curl = notch(k / 20);
    for (const j of [J.HAND_L, J.HAND_R]) {
      mesh(xenoKey(lite, +(j == J.HAND_R), curl), o =>
        xenoHand(o, s, j, curl, CHITIN_X, lite, ORIGIN, ID),
      );
    }
  }
};

/** The ninja's hands, woven as his suit, the plates in the guard's metal. */
export const ninjaHands = (d: Dress) => {
  const { r, s, colors, lod, rigid, build } = d;
  const { p } = r;
  // His hands as the xeno's, rigid pieces a step of the curl (the user, 2026-11-17: improve
  // the hands), so the shader's textures lie on them: the glove woven as his suit, and the
  // plate on the back of the hand and the knuckles' shell in the guard's brushed metal.
  const glove = colors[REGION.GLOVE];
  const cup = +((!!p.rifled || !!p.flaked) && !p.down && !floored(p) && !driving(r));
  // On the yumi's string with an arrow nocked (ninja/pose.ts), the right hand in the draw's hook as
  // the own one (ninja/view.ts DRAW): the last joints round the string, the little finger in, the
  // thumb relaxed toward the palm.
  const draw = +(!!r.hold && !!p.mag && !p.reload);
  const D = kit.ninja.DRAW;
  /** The right fist's curl round a held weapon (grasp.ts), the yumi's arrow on its way. */
  const FIST_CURL = 0.9;
  const talon = kinOf(p.id) === KIND.ZOMBIE;
  const long = talonsOf(r);
  for (const j of [J.HAND_L, J.HAND_R]) {
    const i = +(j == J.HAND_R);
    const curl = notch(talon ? clawing(r, r.curls[i], i) : r.curls[i]);
    // The hook comes as the fingers open from the fist that brought the arrow to the draw's curl
    // (animate.ts), a step of the curl at a time as the hand is built.
    const w = draw * i * Math.min(1, Math.max(0, (FIST_CURL - curl) / (FIST_CURL - D.curl)));
    const key = `ninja hand ${lod < 3} ${i} ${curl} ${cup} ${build} ${w} ${talon} ${long < 1}`;
    // A rising zombie's talons grow frame by frame, apart from the hand (survival/rise/).
    if (long < 1) {
      const only = { claws: 'talon', talon: long, part: 'claws' } as const;
      const other = i ? J.HAND_L : J.HAND_R;
      hands(
        d.out,
        s,
        build,
        [curl, curl],
        glove,
        glove,
        { ...only, cup, kote: FORGED },
        lod < 3,
        other,
      );
    }
    rigid(key, s.pos[j], s.rot[j], (o, a, q) => {
      const at: ReturnType<typeof solve> = { ...s, pos: [], rot: [] };
      [at.pos[j], at.rot[j]] = [a, q];
      const from = o.length;
      hands(
        o,
        at,
        build,
        [curl, curl],
        glove,
        glove,
        // His own glove (ninja/tekko.ts): its plate forged steel, as his forearm guards.
        {
          cup,
          kote: FORGED,
          ...(w && { hook: D.hook * w, little: D.little * w, push: w, to: D.thumb }),
          // A zombie's talons out of his fingertips (survival/crawler/).
          claws: talon && 'talon',
          ...(long < 1 && { part: 'hand' as const }),
        },
        lod < 3,
        j == J.HAND_R ? J.HAND_L : J.HAND_R,
      );
      const v = room(o, 0);
      for (let n = from; n < o.length; n += STRIDE) {
        if (v[n + 8] != -1) {
          continue;
        }
        const k = v[n + 6] / glove[0];
        // The glove and its padded knuckle ridge woven as his suit.
        if (Math.abs(k - 1) < 1e-6 || Math.abs(k - PADDED) < 1e-6) {
          v[n + 8] = WEAVE;
        } else if (Math.abs(k - 0.72) < 1e-6 || v[n + 6] == 0.09) {
          // The plate (0.72 of the glove's colour in hand()) and the shell (its SHELL).
          [v[n + 6], v[n + 7], v[n + 9], v[n + 8]] = [SASH[0], SASH[1], SASH[2], TWILL];
        }
      }
    });
  }
};

/**
 * The ninja's forearm guards (ninja/kote.ts), rigid on his forearms over the bracers, the cords in
 * his team's colour: not on a forearm `gone` says a cut took off.
 */
export const ninjaKote = (d: Dress, gone: (j: number) => boolean = () => false) => {
  const { s, lod, rigid, build, livery } = d;
  const level = (lod > 2 ? 2 : lod ? 1 : 0) as Lod;
  const pair = kit.ninja.kote(level, build, livery.accent);
  [
    [J.HAND_R, J.FOREARM_R],
    [J.HAND_L, J.FOREARM_L],
  ].forEach(([hand, arm], i) => {
    if (!gone(arm)) {
      rigid(
        `kote ${level} ${build} ${livery.accent} ${i}`,
        s.pos[hand],
        s.rot[arm],
        (o, a, q) => placeRigid(o, '', pair[i], q, a),
        1,
        true,
      );
    }
  });
};
