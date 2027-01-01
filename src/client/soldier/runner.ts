// The other players' model: a runner's skin (skin.ts) posed by its gait (gait.ts), in the
// renderer's vertex format. A runner is the last PlayerState seen and the gait that eases the body
// toward it; the dash streaks are the only thing drawn here that the gait does not pose. A
// player's (x, y, z) is the bottom of the feet. No DOM.

import { createFlow } from '../katana/flow';
import { boutOf, handsOf } from '../gladius/bearer';
import { boutOn } from '../gladius/motion/state';
import { guarding } from '../../shared/gun/guard';
import { createWard } from '../katana/ward/state';
import { stowed } from '../body/motion';
import { EYE, STEP_H } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { MODE } from '../../shared/types';
import type { Choice, PlayerState, Rover } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import { createFace, dashing } from '../face/expression';
import { CH } from '../face/features';
import { createGait } from '../gait/create';
import type { Floor, Seat } from '../gait/types';
import { basis } from '../mesh';
import { skeletonOf } from '../rig';
import type { Vec3 } from '../mesh';
import type { Deck } from '../gait/deck';
import { shaved } from '../skin/head';
import { createTrail } from '../katana/trail';
import { hookIn } from '../ninja/wind';
import { far } from './common';
import { fried, grasp } from './grasp';
import type { Look, Runner } from './types';
import { FEMALE } from '../skin/traits';
import { LENGTHS, WATCH } from './data/runner';
import { kit } from '../classes/kit';
import { stanceOf } from '../ready/stance';
export { LENGTHS, SEATED, AIMING, HURT, GRIN, MAD, WATCH } from './data/runner';

/** Whether two looks draw the same runner. */
export const same = (a?: Look, b?: Look) =>
  a?.tone === b?.tone &&
  a?.hair === b?.hair &&
  a?.role === b?.role &&
  a?.bare === b?.bare &&
  a?.gold === b?.gold;

/**
 * The seat of a player who rides: the rover whose `driver` or `rider` he is. Nothing for one on
 * foot, or whose rover is not among `rovers`.
 */
export const seatOf = (p: PlayerState, rovers?: Rover[]): Seat | undefined => {
  const r =
    p.mode == MODE.RIDE ? rovers?.find(r => r.driver == p.id || r.rider == p.id) : undefined;
  return r && { yaw: r.yaw, pitch: r.pitch, roll: r.roll, steer: r.steer, s: +(r.driver != p.id) };
};

/**
 * A woman's traits on the face of her id: never the heavy brow ridge, the wide jaw or the long
 * lower face of the draw, fuller lips, and the scalp's hair flat under her style (hair.ts).
 */
export const femme = (w: Float32Array) => {
  w[CH.RIDGE] = Math.min(w[CH.RIDGE], 0) - 0.3;
  w[CH.JOWL] = Math.min(w[CH.JOWL] * 0.5, 0.1) - 0.2;
  w[CH.CHIN] = Math.min(w[CH.CHIN] * 0.6, 0.2);
  w[CH.NOSE_W] = Math.min(w[CH.NOSE_W], 0.3);
  w[CH.LIPS] = Math.max(w[CH.LIPS], 0) * FEMALE.fullLips[0] + FEMALE.fullLips[1];
  w[CH.LIDS] = Math.min(w[CH.LIDS], 0.3);
  w[CH.HAIR] = 0;
  w[CH.EARS] = Math.min(w[CH.EARS], 0) - 0.4;
};

/** A runner as first seen: in the pose its state asks for, no ease. */
/**
 * `calm`: at ease, not in a fighter's guard (the menu's picture, the user 2026-11-12). `plain`: never in his
 * class's combat-ready stance, over which nothing would be measured (pose-report --measure).
 * `deck`: the landing barge's deck he is first seen on (gait/deck.ts), braced on it from then.
 */
export const createRunner = (
  p: PlayerState,
  seat?: Seat,
  build = 0,
  look?: Choice,
  calm = false,
  plain = false,
  deck?: Deck,
): Runner => {
  // The gestures standing still are a man's: the xeno on all fours makes none (nor as it eats).
  // On its skeleton (skeletonOf()): the xeno's its own, longer armed (the user, 2026-12-08).
  const xeno = look?.role === ROLE.XENO;
  const gait = createGait(calm ? 0 : undefined, skeletonOf(build, xeno), !xeno);
  gait.stance = plain ? undefined : stanceOf(p.id, look);
  const face = createFace(p.id);
  face.w[CH.HAIR] =
    !build && look?.hair !== undefined ? LENGTHS[look.hair] : face.w[CH.HAIR] * +!shaved(p.id);
  if (build) {
    femme(face.w);
  }
  gait.deck = deck;
  const bout = boutOf(undefined, p, look?.role);
  if (bout) {
    // First seen with it in hand: he does not draw it.
    Object.assign(bout, { taken: true, w: 1, hilt: true, blade: 1 });
    boutOn(bout, p, 0, { prog: -1, cut: 0 });
  }
  gait.update(handsOf(bout, p), 0, undefined, seat);
  const fours = look?.role === ROLE.XENO ? kit.xeno.createFours() : undefined;
  fours?.update(p, 0);
  const swim = look?.role === ROLE.XENO ? kit.xeno.createSwim() : undefined;
  swim?.update(p, 0);
  return {
    seat,
    p: { ...p },
    gait,
    fours,
    swim,
    swipe: look?.role === ROLE.XENO ? kit.xeno.createSwiping() : undefined,
    dash: +dashing(p),
    since: 1e3,
    wind: kit.ninja.newWind(),
    reel: { ...kit.ninja.newReel(), take: +(hookIn(p) && look?.role === ROLE.NINJA) },
    aim: 0,
    stow: +stowed(p),
    focus: far(p),
    prog: -1,
    bout,
    flow: createFlow(p.id),
    ward: createWard(p.id, guarding(p)),
    parry: Infinity,
    trail: createTrail(),
    t: 0,
    cannon: 0,
    laser: 0,
    disc: 0,
    hurt: 0,
    grin: 0,
    mad: 0,
    jab: 0,
    curls: grasp(p),
    blow: 0,
    flinch: 0,
    face,
    dt: 0,
    plain,
    build,
    look,
  };
};

/** The floor under a player standing at height `y`: the first top within a step above or below it. */
export const floorOf =
  (world: World, y: number): Floor =>
  (x, z) => {
    const d = ray(world, [x, y + STEP_H, z], [0, -1, 0], 2 * STEP_H);
    return d > 0 && d < 2 * STEP_H ? y + STEP_H - d : y;
  };

/** The runner `p` looks at among `crowd`, and where his head is: none when he looks at no one, or is down. `held` is the one he looked at last. */
export const watched = (
  p: PlayerState,
  crowd: PlayerState[],
  held?: number,
  /** Whether nothing is left of a dead one (Runner.ember). */
  gone?: (id: number) => boolean,
): { id: number; at: Vec3 } | undefined => {
  if (p.down) {
    return;
  }
  const f = basis(p.yaw, p.pitch)[2];
  let best: PlayerState | undefined;
  let near = WATCH.far;
  for (const q of crowd) {
    const d = [q.x - p.x, q.y - p.y, q.z - p.z];
    const l = Math.hypot(...d);
    const kept = q.id == held;
    const burnt = fried(q) >= 1 || gone?.(q.id);
    if (q.id == p.id || l >= (kept ? WATCH.keep : near) || l < 0.3 || burnt) {
      continue;
    }
    const off = Math.acos(Math.min(Math.max((d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l, -1), 1));
    if (kept && off < WATCH.hold) {
      best = q;
      break;
    }
    if (off < WATCH.cone) {
      near = l;
      best = q;
    }
  }
  // A man down is looked at where he lies.
  return best && { id: best.id, at: [best.x, best.y + (best.down ? 0.3 : EYE + 0.06), best.z] };
};
