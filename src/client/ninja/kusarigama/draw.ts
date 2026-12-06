// The kusarigama as held: the sickle in the right fist, the chain from its butt's ring to the left
// fist, and the weight hanging from there or whirled round it. Out of the hand the chain and the weight are drawn by the
// tracer, from the left fist (ninja/flight.ts); the sickle whirling is whirl.ts's, from the right one.
import { add, aim, mix, place, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { JOINT as J } from '../../rig';
import type { solve } from '../../rig';
import type { Lod } from '../../shape/cache';
import { shaftOf, whirled } from './arms';
import type { Beat } from './beat';
import { chain } from './chain';
import { SHAFT, WEIGHT, sickle, weight } from './model';
import { THROWN_OUT } from './whirl';
import { channel, outlet } from './wrist';

/** How far the weight hangs from the fist, his own view's and the others' (m). */
const HANG = { own: 0.07, seen: 0.28 };
/** How much longer the chain is let out as it whirls (m). */
const LET = { own: 0.07, seen: 0.2 };

/** The weight `at` the chain's end, pointing along `d`. */
export const plumb = (out: Out, at: Vec3, d: Vec3, lod: Lod) =>
  place(
    out,
    weight(lod),
    at,
    aim(d, Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [-d[2], 0, d[0]]),
    [0, 0, 0],
    1,
  );

/**
 * Appends it for the solved pose `s` at the beat `b`. `lean` is how the weight swings from straight
 * down (its x and z, as much as it is long), `turn` the eye's space to the world, `both` false while
 * it is put away: only the sickle, the left hand gone elsewhere.
 */
export const drawHook = (
  out: Out,
  s: ReturnType<typeof solve>,
  b: Beat,
  lod: Lod,
  turn: (v: Vec3) => Vec3,
  lean: [number, number],
  both = true,
) => {
  const right = [s.pos[J.HAND_R], s.rot[J.HAND_R], false] as const;
  const [at] = channel(...right);
  const axes = shaftOf(s.rot[J.HAND_R]);
  const flown = b.reap >= THROWN_OUT;
  // Whirling, the chain has its links out there: another's hands keep a plain line.
  const links = flown && lod == 1 ? 0 : lod;
  if (!flown) {
    place(out, sickle(lod), at, axes, [0, 0, 0], 1);
  }
  if (!both) {
    return;
  }
  const left = [s.pos[J.HAND_L], s.rot[J.HAND_L], true] as const;
  // Through the left fist: in under its little finger, out past its thumb.
  const [tail, fist] = [outlet(...left, true), outlet(...left)];
  // From the butt's ring, or from the right fist the sickle has left.
  const ring = flown
    ? outlet(...right, true)
    : add(at, mix([0, 0, 0], axes[2], -(SHAFT.butt + SHAFT.ring + 0.006)));
  const apart = Math.hypot(ring[0] - tail[0], ring[1] - tail[1], ring[2] - tail[2]);
  // Hung from one to the other it has no belly.
  const flat = Math.hypot(ring[0] - tail[0], ring[2] - tail[2]) / (apart || 1);
  // From the fist on: its whole links are the ones in sight.
  chain(out, tail, ring, flat * Math.max(0.02, 0.16 - 0.25 * apart), links);
  if (!b.held) {
    return;
  }
  const own = lod == 2 ? 'own' : 'seen';
  const long = (HANG[own] * (0.25 + 0.75 * b.down) + LET[own] * b.whirl) as number;
  const hang = unit([lean[0], -1, lean[1]]);
  const d = b.whirl > 0.001 ? unit(mix(hang, turn(whirled(b.spin)), b.whirl)) : hang;
  const end = add(fist, mix([0, 0, 0], d, long));
  // Its last link in the weight.
  chain(out, fist, add(end, mix([0, 0, 0], d, 0.006)), 0, links);
  plumb(out, end, d, lod);
};

/** Where the weight's chain is tied, behind its head in flight. */
export const TIED = WEIGHT[0] * 2;
