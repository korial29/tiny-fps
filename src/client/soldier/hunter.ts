import { COVER } from '../armor/regions/types';
import { hunterWears, rankedOf } from '../armor/rank/pieces';
import type { PlayerState } from '../../shared/types';
import { CANNON_FOLD, CANNON_HINGE } from '../hunter/constants';
import { HUNTER_REST, hunterWristEnds } from '../hunter/rest';
import type { HunterPiece } from '../hunter/animation';
import { STRIDE, add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, slerp, turn } from '../rig';
import type { Quat } from '../rig';
import { husking } from '../skin/gash';
import { shredded } from '../skin/severed';
import { sliced } from '../shape/slices';
import type { Look } from './types';
import { ID, ORIGIN, mesh } from '../render/store';
import { scratch } from '../verts';
import { room } from '../verts';
import type { Out } from '../verts';
import { kit } from '../classes/kit';
export { HUNTER_GEAR } from './data/hunter';

export type HunterLod = 0 | 1;
export const hunterTrail = hunterWristEnds().map(p => sub(p, HUNTER_REST[J.FOREARM_R]));
/** The far level leaves out the dreadlocks and the visor grille. */
export const hunterPieces = (...of: Pieces) => kit.hunter.hunterRig(...rigOf(...of));
type Pieces = [
  lod: HunterLod,
  talon?: boolean,
  cover?: number,
  /** Without his helmet (Look.bare): his own head, whatever the helmet's piece says. */
  bare?: boolean,
];
/** hunterRig()'s arguments for them. */
const rigOf = (...[lod, talon = false, cover = COVER.ALL, bare = false]: Pieces) =>
  [
    lod,
    (name: string) =>
      (lod === 0 && (name.startsWith('Dreads') || name === 'Visor grille')) ||
      !hunterWears(name, cover),
    talon,
    bare ? cover & ~COVER.HEAD : cover,
    bare,
  ] as const;
/** Each piece's key in the store, made once: a Hunter has some forty pieces a frame. */
const hunterKeys = new WeakMap<HunterPiece, string>();
export const hunterKey = (
  lod: HunterLod,
  piece: HunterPiece,
  cover: number = COVER.ALL,
  bare = false,
) => {
  let key = hunterKeys.get(piece);
  if (!key) {
    // A ranked Hunter's pieces (hunterPieces()'s `cover`) are other meshes on the same joints.
    hunterKeys.set(
      piece,
      (key = `hunter ${lod} ${piece.joint} ${+piece.thin} ${+piece.harpoon} ${+piece.cannon} ${+piece.disc} ${piece.strip?.i ?? ''} ${+!!piece.talon}${piece.stub ? ' claws' : ''}${piece.gilt ? ' gilt' : ''}${piece.knee ? ' knee' : ''}${piece.blades ? ' blades' : ''}${cover == COVER.ALL && !bare ? '' : ` c${bare ? cover & ~COVER.HEAD : cover}`}${bare ? ' bare' : ''}`),
    );
  }
  return key;
};
/**
 * The shoulder cannon's hinge and turn on a Hunter whose chest is at `chest` turned by `q`: stowed
 * (k 0) it lies back along the shoulder, CANNON_FOLD about the hinge from the chest's frame; out
 * (k 1) it points along his look.
 */
export const cannonOf = (
  chest: Vec3,
  q: Quat,
  p: Pick<PlayerState, 'yaw' | 'pitch'>,
  k: number,
): [Vec3, Quat] => {
  const hinge = add(chest, turn(q, sub(CANNON_HINGE, HUNTER_REST[J.CHEST])));
  const stowed = mul(q, axis([1, 0, 0], CANNON_FOLD));
  const look = mul(axis([0, 1, 0], p.yaw), axis([1, 0, 0], p.pitch));
  return [hinge, slerp(stowed, look, kit.hunter.folded(k))];
};

const AXES: Vec3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** The Hunter's joints this frame (hunterPose()), reused. */
export const hunterAt: Vec3[] = [];

let hunterWarmed = false;
/** Whether his picture's pieces are built (hunterPictureSteps()). */
let hunterPictured = false;

/** Build and index the Hunter models before they can be drawn during a match. */
export const warmHunter = () => hunterSteps().forEach(finish);
/** Runs a step to its end. */
const finish = (step: () => boolean | void) => {
  while (step()) {}
};

/** His pieces at the level `lod` (0 far, 1 near), in slices: some 300 ms near. */
const pieceStep = (lod: 0 | 1, cover?: number, bare?: boolean) =>
  sliced(function* () {
    for (const piece of (yield* kit.hunter.rigging(...rigOf(lod, false, cover, bare))).pieces) {
      yield;
      mesh(hunterKey(lod, piece, cover, bare), o => placeHunterPart(o, piece.vertices, ORIGIN, ID));
    }
  });

/** His repeater's pieces. */
const repeaterStep = sliced(function* () {
  for (const [key, vertices] of kit.hunter.repeaterAll()) {
    yield;
    mesh(key, o => placeHunterPart(o, vertices, ORIGIN, ID));
  }
});

/**
 * His harpoon's shell, slide and stock, far, near and in his own hands (2), not on the frame it
 * first comes to hand (the user, 2026-12-18).
 */
const harpoonStep = sliced(function* () {
  for (const lod of [0, 1, 2] as const) {
    scratch(v => kit.hunter.drawHarpoon(v, lod, ORIGIN, AXES, 1, 1, true, 1, []));
    yield;
  }
});

/** warmHunter() a level at a time, a step each in slices (render.ts warmSteps()). */
export const hunterSteps = (): (() => boolean | void)[] =>
  hunterWarmed
    ? []
    : [
        pieceStep(0),
        ...(hunterPictured ? [] : [pieceStep(1), repeaterStep]),
        // What his kills leave (PlayerState.shred): some 30 ms for the trunks, 100 for the husks, not
        // in the frame of the first.
        // A level a step: the four husks in one took over a second, a task the character screen,
        // drawn by then, would freeze for (hud/lobby.ts).
        ...[0, 1, 2, 3].map(lod =>
          sliced(function* () {
            yield* shredded(lod);
            yield* shredded(lod, 1);
          }),
        ),
        ...[0, 1, 2, 3].map(lod => sliced(() => husking(lod))),
        ...(hunterPictured ? [] : [harpoonStep]),
        () => {
          hunterWarmed = hunterPictured = true;
        },
      ];

/** The pieces of the armour of `look` that hunterSteps() does not build: a rank's, or without his helmet (hunterPieces()'s `cover` and `bare`). */
export const rankSteps = (look: Look): (() => boolean | void)[] => {
  const cover = rankedOf(look.rank)?.cover ?? COVER.ALL;
  return look.bare || cover !== COVER.ALL
    ? ([0, 1] as const).map(lod => pieceStep(lod, cover, !!look.bare))
    : [];
};

/** The ranked pictures' pieces already built (hunterPictureSteps()), by armour and bare head. */
const ranked = new Set<string>();

/**
 * What a picture of him draws of hunterSteps() (render/shots.ts pictureSteps(), render/portrait.ts):
 * his near pieces (HUNTER_FRAME's 4.6 m), repeater and harpoon, without his far pieces nor what his
 * kills leave, whose husks took a second before the character screen's Hunter showed (the user,
 * 2026-12-20). The conquest's picture draws his rank's armour, and his bare head before the helmet
 * (`look`'s `rank` and `bare`): those pieces instead of the whole set's, which the rest of the
 * warm-up then builds.
 */
export const hunterPictureSteps = (look?: Look): (() => boolean | void)[] => {
  const bare = !!look?.bare;
  const cover = rankedOf(look?.rank)?.cover ?? COVER.ALL;
  if (bare || cover !== COVER.ALL) {
    const worn = bare ? `${cover & ~COVER.HEAD} bare` : `${cover}`;
    return ranked.has(worn)
      ? []
      : [
          ...(bare ? [() => void kit.hunter.bareHead(1)] : []),
          pieceStep(1, cover, bare),
          ...(hunterWarmed || hunterPictured ? [] : [repeaterStep, harpoonStep]),
          () => void ranked.add(worn),
        ];
  }
  return hunterWarmed || hunterPictured
    ? []
    : [
        pieceStep(1),
        repeaterStep,
        harpoonStep,
        () => {
          hunterPictured = true;
        },
      ];
};

/** hunterPictureSteps() at once. */
export const warmHunterPicture = (look?: Look) => hunterPictureSteps(look).forEach(finish);

/** A hand's talons `k` grown, between `stub` and `full`, vertex for vertex: one buffer, reused. */
export const growing = (stub: number[], full: number[], k: number): number[] => {
  for (let i = 0; i < full.length; i++) {
    grown[i] = stub[i] + (full[i] - stub[i]) * k;
  }
  grown.length = full.length;
  return grown;
};
const grown: number[] = [];

/** Places a part of the Hunter's complete rest-pose model at the player's feet and heading. */
export const placeHunterPart = (out: Out, vertices: number[], at: Vec3, q: Quat): void => {
  const dst = room(out, vertices.length);
  let w = out.length;
  const [qx, qy, qz, qw] = q;
  const [ax, ay, az] = at;
  for (let i = 0; i < vertices.length; i += STRIDE) {
    const x = vertices[i],
      y = vertices[i + 1],
      z = vertices[i + 2],
      tx = 2 * (qy * z - qz * y),
      ty = 2 * (qz * x - qx * z),
      tz = 2 * (qx * y - qy * x);
    dst[w++] = ax + x + qw * tx + qy * tz - qz * ty;
    dst[w++] = ay + y + qw * ty + qz * tx - qx * tz;
    dst[w++] = az + z + qw * tz + qx * ty - qy * tx;
    const nx = vertices[i + 3],
      ny = vertices[i + 4],
      nz = vertices[i + 5],
      ntx = 2 * (qy * nz - qz * ny),
      nty = 2 * (qz * nx - qx * nz),
      ntz = 2 * (qx * ny - qy * nx);
    dst[w++] = nx + qw * ntx + qy * ntz - qz * nty;
    dst[w++] = ny + qw * nty + qz * ntx - qx * ntz;
    dst[w++] = nz + qw * ntz + qx * nty - qy * ntx;
    dst[w++] = vertices[i + 6];
    dst[w++] = vertices[i + 7];
    dst[w++] = vertices[i + 8];
    dst[w++] = vertices[i + 9];
  }
  out.length = w;
};
