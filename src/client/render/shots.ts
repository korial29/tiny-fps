import type { Vec3 } from '../mesh';
import { ROLE } from '../../shared/kit';
import { LIMB } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import type { WorldDef } from '../../shared/world';
import type { Look } from '../soldier/types';
import { rackWeapon, vestMesh } from './props';
import { beast, bodied, body } from '../skin/pose';
import { cutting } from '../skin/severed';
import type { Skin } from '../skin/lofts';
import { sliced } from '../shape/slices';
import type { Slices } from '../shape/slices';
import { gash, husk } from '../skin/gash';
import { isSurvival } from '../survival/look';
import { dressing, preparing } from '../armor/wear';
import { plate } from '../boons';
import { skinOf, skinning } from './flesh';
import { HEADS, STYLES } from '../hair/constants';
import { tress } from '../hair/assemble';
import { MAX_PIXELS } from './constants';
import { closeMesh } from '../hair/close';
import { ID, ORIGIN, mesh } from './store';
import { plating, textures } from './textures';
import { kit } from '../classes/kit';
import { arms } from '../weapons/kit';
import { scratch } from '../verts';

/** Pixels high a picture is drawn at least, for a small card's to be smooth. */
export const PICTURE_MIN = 320;

/** A character card's picture: how high over the map he stands (m), the camera's height over his feet and its distance (m), its angle off his front and his own off the sun (rad), its field of view (degrees), and how far it steps to its right (m). */
export const PORTRAIT = { y: 500, eye: 1.3, away: 2.5, turn: -0.35, sun: 0.9, fov: 30, side: 0 };
/**
 * The Hunter's framing over any picture's (portrait()): the complete Hunter model is taller than a
 * standard runner, so his mask and boots stay in the frame together.
 */
export const HUNTER_FRAME = { eye: 1.19, away: 4.6, turn: -0.1 };
/** A haircut's picture: the head alone, seen three quarters from behind so a tail or a bun shows. */
export const HEAD: Shot = {
  ...PORTRAIT,
  ...{ eye: 1.6, away: 1.5, turn: -0.9, fov: 20, side: -0.12 },
  calm: true,
};
/** A picture's framing. */
export type Shot = typeof PORTRAIT & {
  /**
   * At ease, the arms down: a picture of the head alone, which the class's combat-ready stance
   * (ready/, 2026-12-21) would take out of its frame. The others stand ready as in a match.
   */
  calm?: boolean;
  /** The marine without his cigar: held in his teeth, it bared them in a smirk. */
  noCigar?: boolean;
  /** Framed for the Hunter already: HUNTER_FRAME is not laid over it. */
  framed?: boolean;
  /** What he holds, over the empty hands of a picture (the character screen's weapon). */
  hold?: Partial<PlayerState>;
  /** Radians he is turned from his usual pose, towards his left: a weapon held ahead then shows across the picture. */
  spin?: number;
};
/**
 * An ally's face on the radio screen: the head nearly from the front, a man's. His
 * mouth closed, with no grin nor cigar: the smile looked dated (the user, 2026-12-23).
 */
export const FACE: Shot = {
  ...PORTRAIT,
  ...{ eye: 1.6, away: 1.4, turn: -0.3, fov: 14.5 },
  calm: true,
  noCigar: true,
};
/**
 * The classes whose head is not where a bare-faced man's is (the user, 2026-12-23: the xeno was cut
 * by the frame, the Hunter's was not his own head). The xeno's skull runs long ahead of its
 * shoulders: seen from further off its side, and wider. The Hunter's is from as far as his other
 * pictures (HUNTER_FRAME), so his near pieces, already built, draw it.
 */
const FACES: Partial<Record<number, Partial<Shot>>> = {
  [ROLE.ASTRONAUT]: { eye: 1.58, fov: 17 },
  [ROLE.XENO]: { eye: 1.44, away: 3, fov: 13.5, turn: -0.7, side: -0.11 },
  [ROLE.HUNTER]: { eye: 1.95, away: 4.6, fov: 7, turn: -0.3, framed: true },
};
/** How much lower a woman's head is, m. */
const HER_DROP = 0.03;
/** The radio screen's framing of a speaker of class `role` in `build`. */
export const faceShot = (role: number, build = 0): Shot => {
  const shot = { ...FACE, ...FACES[role] };
  const her = build == 1 && role != ROLE.XENO && role != ROLE.HUNTER;
  return her ? { ...shot, eye: shot.eye - HER_DROP } : shot;
};

/** The sun `dir` (a unit vector) brought down to the height `y` on the same side. */
export const lowered = ([x, , z]: Vec3, y: number): Vec3 => {
  const k = Math.sqrt(1 - y * y) / (Math.hypot(x, z) || 1);
  return [x * k, y, z * k];
};

/** The canvas size in device pixels: the CSS size times the pixel ratio (2 at most), scaled down to MAX_PIXELS. */
export const backing = (cw: number, ch: number, dpr: number): [number, number] => {
  const k = Math.min(dpr, 2, Math.sqrt(MAX_PIXELS / (cw * ch || 1)));
  return [Math.round(cw * k), Math.round(ch * k)];
};

/** Throws when the browser has no WebGL2. */
/**
 * What a renderer builds before its first frame, as steps of a few tens of milliseconds, each kept
 * where every renderer finds it (memoized, or in the GPU store): the runners' skins at every level,
 * now, built on the first runner to come near (the close one with its face's channels takes a
 * tenth of a second) they would stall a frame of the match. So would their armour's recipes (a
 * quarter of a second close up; the own body's, close and of the own `build`, a third of a second
 * on the first frame), the halves a katana's cut makes of each (cut(), some 40 ms for every level
 * and limb), the close hair, every style, hers and the man's (half a second for her five: a style can come with a
 * player who joins or change in the menu mid-match), the xeno's skins and rigid pieces (its
 * close skull alone took a frame of 70 ms), the racks' weapons and the textures. An armour's
 * recipe is a step of many (preparing()), a slice of its skin at a time. createRenderer()
 * runs them at once; play/entry.ts runs them one task each before, so the loading screen paints on.
 * `own` is the own runner's build, whose first-person body is drawn close: a match's, not the
 * character screen's. `hunter`: the Hunter's pieces too (warmHunter()), which the character
 * screen draws on a tile and a match only once one comes.
 */
/** A step of a renderer's warm-up: true when it has more to do (it is run again). */
export type Step = () => boolean | void;

/** Runs `step` to its end. */
export const through = (step: Step) => {
  while (step()) {}
};

/** The limbs a cut takes (LIMB). */
const LIMBS = [LIMB.HEAD, LIMB.ARM_L, LIMB.ARM_R, LIMB.LEG_L, LIMB.LEG_R] as const;

/** The armour's recipe on the skin `body` makes, both in slices. */
const armoured = (body: () => Slices<Skin>, fine: boolean) =>
  sliced(function* () {
    const s = yield* body();
    while (preparing(s, fine)) {
      yield;
    }
  });

/** Each limb's halves of the cut `cutting` makes. */
const halved = (cutting: (limb: number) => Slices<Skin[]>) =>
  sliced(function* () {
    for (const limb of LIMBS) {
      yield* cutting(limb);
      yield;
    }
  });

/** The xeno's body less the arm `limb`. */
// oxlint-disable-next-line require-yield -- built whole before (gash())
function* gashed(lod: number, limb: number): Slices<Skin> {
  return gash(lod, limb)[0];
}

/** The skins `of` makes, for the shader. */
const packed = (of: () => Slices<Skin | Skin[]>) =>
  sliced(function* () {
    for (const s of [yield* of()].flat()) {
      yield* skinning(s);
      yield;
    }
  });

/**
 * A build's skins at the levels runners are drawn at, their armour's recipes and the halves of the
 * cuts: each step in slices, for the first woman of a match under way (late/).
 */
export const outfit = (build: number): Step[] => {
  const { garb } = kit.ninja;
  return [
    ...[0, 1, 3].map(lod => armoured(() => bodied(lod, build), lod > 2)),
    // The ninja's, cut out of the body under his clothes (ninja/garb/).
    ...[0, 1, 3].map(lod => armoured(() => garb.slices.body(lod, build), lod > 2)),
    ...[0, 1, 2, 3].map(lod => halved(limb => cutting(lod, limb, build))),
    // The marine's uniform where he has no plates, and the halves of its cuts (fatigues/).
    ...[0, 1, 2, 3].map(lod => sliced(() => kit.fatigues.slices.body(lod, build))),
    ...[0, 1, 3].map(lod => packed(() => kit.fatigues.slices.body(lod, build))),
    ...[0, 1, 2, 3].map(lod => halved(limb => kit.fatigues.slices.cut(lod, limb, build))),
    // The ninja's trousers and sleeves on his skin, and the halves of its cuts (ninja/garb/).
    ...[0, 1, 3].map(lod => packed(() => garb.slices.body(lod, build))),
    ...[0, 1, 2, 3].map(lod => halved(limb => garb.slices.cut(lod, limb, build))),
    // Beheaded, as a glory kill leaves him: the body and the head for the shader, some 12 ms of the
    // kill's frame close up. The other limbs are left to their first cut: 1.6 MB each close up.
    ...[0, 1, 3].map(lod => packed(() => cutting(lod, LIMB.HEAD, build))),
    ...[0, 1, 3].map(lod => packed(() => garb.slices.cut(lod, LIMB.HEAD, build))),
  ];
};

/**
 * What the own body draws of a runner in `build`, close: his skin's armour, and what he wears of it
 * as the map's marine (or astronaut) and as its ninja (body/draw.ts).
 */
export const ownSteps = (build: number, def?: Pick<WorldDef, 'helmets' | 'armor'>): Step[] => [
  armoured(() => bodied(2, build), true),
  // A page that starts out of his eyes (the tactics) made these on its first frame in them.
  ...(def ? [false, true] : [])
    .filter(ninja => (ninja ? !def!.helmets : def!.armor))
    .map(ninja =>
      sliced(function* () {
        const s = yield* ninja ? kit.ninja.garb.slices.body(2, build) : bodied(2, build);
        yield* dressing(s, true, ninja, !!def!.helmets && !ninja, !def!.armor);
      }),
    ),
];

export const warmSteps = (
  own?: number,
  hunter = false,
  /** The map's: with space helmets, its suits (soldier/suits.ts), over its armour or not. */
  def?: Pick<WorldDef, 'helmets' | 'armor'>,
): Step[] => [
  ...(hunter ? arms.hunterSteps() : []),
  () => void textures(),
  plating,
  ...outfit(0),
  arms.rehearse,
  // Every weapon held, far, near and in the own hands, through a reload (gun/warm.ts).
  ...arms.armsSteps(),
  // The ninja's guard at its three levels (mask()'s far, near and close builds): the first ninja
  // seen near or close built his in a frame of the match, 130 ms on Landfall (2026-12-18).
  ...[
    [true, false],
    [false, false],
    [false, true],
  ].map(
    ([far, fine]) =>
      () =>
        scratch(v => kit.ninja.mask(v, ORIGIN, ID, 0, undefined, far, undefined, fine)),
  ),
  // The cloth round his neck and his buckle at their levels: 2 to 9 ms each (2026-12-25).
  ...[0, 1, 2].map(level => () => scratch(v => kit.ninja.scarf(v, ORIGIN, ID, level))),
  ...[false, true].map(fine => () => {
    scratch(v => kit.ninja.buckle(v, ORIGIN, ID, 0, fine));
    scratch(v => kit.ninja.buckle(v, ORIGIN, ID, 1, fine));
  }),
  ...(own === undefined ? [] : ownSteps(own, def)),
  ...Array.from({ length: HEADS }, (_, s) => () => void closeMesh(s)),
  // The man's cuts near and far too: a man who changes his in the menu is in the match already.
  ...[true, false].map(fine => () => {
    for (let s = STYLES; s < HEADS; s++) {
      tress(s, fine);
    }
  }),
  () => [0, 1, 2, 3].forEach(lod => beast(lod)),
  // Its skins down without a limb (gash()) or all of them (husk()): built on its first kill, they
  // stalled that frame by 20 to 100 ms in survival.
  ...[0, 1, 3].map(lod => () => {
    for (let limb = LIMB.HEAD; limb <= LIMB.LEG_R; limb++) {
      gash(lod, limb);
    }
    husk(lod);
    // Its tail, straight, which the shader bends (bend.ts).
    kit.xeno.straightOf(lod);
  }),
  // One that lives on without an arm (ragdoll/arm.ts), for the shader: 2 ms near, 4 close, in the frame of
  // the hit; and its own view without it, 5 ms an arm.
  ...[LIMB.ARM_L, LIMB.ARM_R].flatMap(limb => [
    ...[0, 1, 3].map(lod => packed(() => gashed(lod, limb))),
    ...(isSurvival() ? [] : [() => void kit.xeno.forearmed(gash(2, limb)[0])]),
  ]),
  ...[0, 1, 3].map(
    lod => () =>
      kit.xeno.partsOf(lod).forEach(({ key, make }) => mesh(key, o => make(o, ORIGIN, ID))),
  ),
  // Its hands at each step of their curl, near and close: a dying one's going limp were built on
  // the frames of its death (soldier/hands.ts warmXenoHands()).
  ...[true, false].map(lite => () => arms.warmXenoHands(lite)),
  // Its own hands in its own view, some 60 ms: in every room a player can be it (all but
  // survival's), so that one who joins late or changes class in the match builds none.
  // Its forearms' relief there too (xeno/forearm.ts).
  ...(isSurvival() ? [] : [() => arms.warmClaws(), () => void kit.xeno.forearmed(beast(2))]),
  ...(def?.helmets ? arms.suits(!!def.armor) : []),
  () => {
    // The flak shotgun's and the rocket launcher's too: built on the first rack in view before
    // (2026-12-24, the tactics' Tab).
    [0, 2, 3, 4, 5].forEach(kind => rackWeapon(kind));
    [0, 1, 2, 3, 4].forEach(kind => rackWeapon(kind, 'hunter'));
    [0, 1, 2, 3, 4].forEach(kind => rackWeapon(kind, 'ninja'));
    vestMesh();
    // The super armour's gold shell (boons/: plateMesh()), built on the first one in view before.
    scratch(v => plate(v, ORIGIN, 0, []));
  },
];

/**
 * What a character screen's picture of `role` in `build` draws at the level `lod`, and nothing
 * else, as steps (hud/lobby.ts): the textures, the skin's armour recipe at that level, the ninja's
 * guard, the xeno's skin and pieces, the Hunter's pieces (hunterPictureSteps(), which
 * portrait() warms too). The screen runs these before its first picture and the rest of
 * warmSteps() after it (the user, 2026-12-19: the picture took seconds, waiting for every class's
 * and weapon's builds). What is left (the held weapon, a rank's armour) is built by the picture's
 * own frame; `look` tells the Hunter's pictures without his helmet.
 */
export const pictureSteps = (role: number, build: number, lod: number, look?: Look): Step[] => [
  () => void textures(),
  plating,
  ...(role === ROLE.HUNTER ? arms.hunterPictureSteps(look) : []),
  ...(role === ROLE.XENO
    ? [
        () => void beast(lod),
        () => kit.xeno.partsOf(lod).forEach(({ key, make }) => mesh(key, o => make(o, ORIGIN, ID))),
      ]
    : [
        () =>
          preparing(
            role === ROLE.NINJA ? kit.ninja.garb.body(lod, build) : body(lod, build),
            lod > 2,
          ),
      ]),
  ...(role === ROLE.MARINE ? [() => void skinOf(kit.fatigues.body(lod, build))] : []),
  ...(role === ROLE.NINJA
    ? [() => scratch(v => kit.ninja.mask(v, ORIGIN, ID, 0, undefined, false, undefined, lod > 2))]
    : []),
];
