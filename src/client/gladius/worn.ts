// The sabre in the marine's hand and the shield's bracelet on his forearm, drawn on a solved body: his own or another's.
import { S as SLANT, C } from '../katana/constants';
import { add, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul } from '../rig';
import type { Quat, solve } from '../rig';
import type { Lod } from '../shape/cache';
import type { Out } from '../verts';
import { bracelet } from './bracelet';
import type { Over } from './bracelet';
import type { Bout } from './motion/state';
import { raisedShield, shield } from './shield';
import { blade, heldGladius, hilt, lit, seatOf } from './sword';

/** Metres under which each is drawn in its close detail, and in its middle one. */
const NEAR = [5, 10];
export const lodAt = (away: number): Lod => (away < NEAR[0] ? 2 : away < NEAR[1] ? 1 : 0);

/** How far the katana's blade leans off the sabre's in the same hand, about its knuckles, radians (katana/constants.ts). */
const LEAN = Math.atan2(SLANT, C);

/** The hand to draw the sabre in for the wrist `pos` turned by `q`, so that its blade lies `k` of the way to where a katana's would. */
export const leant = (pos: Vec3, q: Quat, k: number): [Vec3, Quat] => {
  if (k <= 0) {
    return [pos, q];
  }
  const to = mul(q, axis([1, 0, 0], -LEAN * k));
  // The hilt's middle stays in the fist.
  return [add(pos, sub(seatOf(pos, q), seatOf(pos, to))), to];
};

/** How long the blade of a sabre let fall takes to go out, seconds. */
const GOES_OUT = 0.25;
/** How far it still is, `t` seconds after it left the hand. */
export const dying = (t: number): number => Math.max(0, 1 - t / GOES_OUT);

/** The sabre in his right hand, its blade `open`, leant by `k` (leant()), from `away` metres. */
export const sabre = (
  out: Out,
  s: ReturnType<typeof solve>,
  open: number,
  away: number,
  k = 0,
): void => {
  const [pos, q] = leant(s.pos[J.HAND_R], s.rot[J.HAND_R], k);
  heldGladius(out, pos, q, lodAt(away), open, away);
};

/** The shield out of the bracelet on his left forearm, as far as his bout has it. */
export const shieldOut = (
  out: Out,
  s: ReturnType<typeof solve>,
  b: Pick<Bout, 'shield'> | undefined,
  away: number,
  over: Over,
): void => {
  if (b && b.shield > 0) {
    raisedShield(out, s.pos[J.HAND_L], s.rot[J.FOREARM_L], lodAt(away), over, b.shield, away);
  }
};

/** Every mesh of both built, for the warm-up at load (gun/warm.ts): their shapes at each detail, and one of the light's. */
export const warmed = (): void => {
  for (const lod of [0, 1, 2] as const) {
    hilt(lod);
    lit(lod, 1);
    blade(lod, 1);
    shield(lod, 1);
    bracelet(lod, 'plate');
    bracelet(lod, 'sleeve');
  }
};
