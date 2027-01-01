// The blade of a move through its foe (types.ts Steel): the wrist and the elbow it takes for the
// steel, as drawn, to run through a spot of his joint's. A wrist blade lies on its forearm, off the
// wrist's line, so the arm is laid, looked at and laid again (PASSES). Pure, no DOM.
import { WRIST_UP, stature } from '../hunter/constants';
import { hunterWristEnds, HUNTER_REST } from '../hunter/rest';
import { wristEnds } from '../katana/wrist';
import { add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, RESTS, SKELETON, turn } from '../rig';
import type { Pose, Quat, solve } from '../rig';
import { along } from '../shape/vec';
import { STEEL } from './data';
import { way as across } from './figure';
import type { Stage } from './figure';
import { at } from './track';
import type { Kin, Move, Steel } from './types';

type Solved = Pick<ReturnType<typeof solve>, 'pos' | 'rot'>;
/** The middle of the two blades of a body as drawn, from their heels to their points, `long` times as long. */
export type Blades = (s: Solved, long: number) => [heel: Vec3, point: Vec3];

/** As his own eyes see them (body/draw.ts). */
export const ownBlades: Blades = ({ pos, rot }, long) => {
  const [o, q] = [pos[J.HAND_R], rot[J.FOREARM_R]];
  return wristEnds([0, 0, 0], [0, 0, 0, 1]).map(([x, y, z]) =>
    add(o, turn(q, [x, y * long, z])),
  ) as [Vec3, Vec3];
};
/** The blades on the Hunter's own forearm, and the height of their mount on it, as sculpted (model/arms.ts bladeMount()). */
const [HEEL, POINT] = hunterWristEnds().map(p => sub(p, HUNTER_REST[J.FOREARM_R]));
const MOUNT = HUNTER_REST[J.HAND_R][1] + WRIST_UP * stature - HUNTER_REST[J.FOREARM_R][1];
/** As the others see them: `pos` his own bones' (hunterPose()). */
export const seenBlades: Blades = ({ pos, rot }, long) =>
  [HEEL, POINT].map(([x, y, z]) =>
    add(pos[J.FOREARM_R], turn(rot[J.FOREARM_R], [x, MOUNT + (y - MOUNT) * long, z])),
  ) as [Vec3, Vec3];

/** By how much they are slid out of their housing beyond a fight's (Steel.slid). */
const out = (s: Steel, e: number): number => (s.slid ? at(s.slid, e)[0] : 0);

/** How long the blades of `m` are at `e` through a `kin`'s head, to what they are in a fight. */
export const longOf = ({ steel }: Move, e: number, kin: Kin): number =>
  steel?.long ? 1 + (steel.long[kin] - 1) * out(steel, e) : 1;

/** Whose head it is: a man's, a Hunter's drawn on his own bones, a xeno's. */
export const kinOf = (rests: Vec3[] | undefined, drawn: boolean): Kin =>
  drawn ? 'hunter' : rests === RESTS[SKELETON.XENO] ? 'xeno' : 'man';

const span = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

/** The foe at a tick: his joints as drawn, their turns, and whose they are. */
export interface Foe {
  pos: Vec3[];
  rot: Quat[];
  kin: Kin;
}
/** The way [yaw to the left, pitch up], degrees, points on the stage `g`. */
export const aimed = (g: Stage, yaw: number, pitch: number): Vec3 => {
  const [y, p] = [yaw, pitch].map(a => (a * Math.PI) / 180);
  return across(g, [-Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)]);
};
/** The spot the blades go through, and the way they go, at `e` on the stage `g`. */
export const mark = (
  { joint: last, first, at: spots, way, drag }: Steel,
  foe: Foe,
  g?: Stage,
  e = 0,
): [Vec3, Vec3] => {
  const joint = first && e < first.until ? first.joint : last;
  const spot = add(foe.pos[joint], turn(foe.rot[joint], spots[foe.kin] as unknown as Vec3));
  if (drag && g) {
    const [s, a, u, yaw, pitch] = at(drag, e);
    return [add(spot, across(g, [s, a, u])), aimed(g, yaw, pitch)];
  }
  return [spot, unit(turn(foe.rot[joint], way[foe.kin] as unknown as Vec3))];
};

/** Where a limb is held (figure.ts Rooted.held). */
export type Hold = [wrist: Vec3, share: number, elbow?: Vec3, hand?: Quat];

/**
 * The pose `lay` makes of the right arm's hold, its blades through the foe: `lay` is asked again
 * with the wrist moved by what the steel, as `drawn` on that pose, still misses. Without steel in
 * him at `e`, `lay` with no hold.
 */
export const run = (
  move: Move,
  e: number,
  foe: () => Foe,
  lay: (arm?: Hold) => Pose,
  drawn: (q: Pose) => { own: Solved; shown: Solved },
  blades: Blades,
  /** The stage, for steel laid across him (Steel.drag). */
  g?: Stage,
): Pose => {
  const { steel } = move;
  const share = steel ? at(steel.on, e)[0] : 0;
  if (!steel || share <= 0) {
    return lay();
  }
  const through = foe();
  const [to, way] = mark(steel, through, g, e);
  const past = at(steel.tip, e)[0] + (steel.past?.[through.kin] ?? 0) * out(steel, e);
  const long = longOf(move, e, through.kin);
  let wrist = along(to, way, past - STEEL.REACH * long);
  let elbow = along(wrist, way, -STEEL.FOREARM);
  // Out of the arm's reach it never settles: the nearest it came is kept.
  let best: { off: number; hold: Hold } | undefined;
  // Laid across him, the wrist turns with each correction: taken whole, they overshoot and hunt.
  const [nudge, bend] = steel.drag ? STEEL.EASE : [1, 1];
  for (let n = 0; n < STEEL.PASSES; n++) {
    // Found as if wholly held there, whatever the share.
    const { own, shown } = drawn(lay([wrist, 1, elbow]));
    const [heel, point] = blades(shown, long);
    const is = unit(sub(point, heel));
    // The wrist it would take, on the way the steel points: the arm may not bring it all the way round.
    const miss = sub(along(to, is, past), point);
    const off = Math.hypot(...miss) + STEEL.SKEW * Math.hypot(...sub(way, is));
    if (!best || off < best.off) {
      best = { off, hold: [wrist, share, elbow] };
    }
    wrist = along(own.pos[J.HAND_R], miss, nudge);
    const fore = unit(sub(own.pos[J.HAND_R], own.pos[J.FOREARM_R]));
    // The forearm turned by as much as its blades are off the way.
    const aim = unit(along(fore, sub(way, is), bend));
    elbow = along(wrist, aim, -span(own.pos[J.HAND_R], own.pos[J.FOREARM_R]));
  }
  return lay(best!.hold);
};
