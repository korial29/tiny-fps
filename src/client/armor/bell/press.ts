// The laser rifle's butt against the marine's right bell (the user, 2026-12-14: the stock goes
// through nothing): it brushes past the front of the bell's rim as it leaves the shoulder for the
// reload and as it comes back, and looking up it went 18 mm into it. There the rim gives, back toward
// the arm, and springs out again behind it: a share of PRESS by how near the stock is.
import { axes, grip } from '../../gun/reload';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Quat } from '../../rig';
import { ease, span } from '../../shape/ease';
import { bend } from './bend';
import type { Bend } from './bend';
import { BELL, PRESS } from './data';
import { bell } from './shape';

const UP: Vec3 = [0, 1, 0];
/** The front of the bell's rim, where the stock passes. */
const RIM = PRESS.rim.map(([u, v]) => bell(u, v));

/** How far the rifle in the right hand presses the right bell, placed `at` by bellAt(), at the front of its rim (metres). */
export const pressOf = (
  { pos, rot }: { pos: Vec3[]; rot: Quat[] },
  { t, q, e }: { t: Vec3; q: Quat; e: Bend },
  build = 0,
): number => {
  const hand = rot[J.HAND_R];
  const [o, ahead] = [grip(pos[J.HAND_R], hand, 3), axes(hand, 3)[2]];
  const { butt, near, most } = PRESS;
  // Its butt out of the shoulder's reach: the aim, and most of the reload.
  const end = Math.hypot(...o.map((c, i) => c - ahead[i] * butt - t[i]));
  if (end > PRESS.reach) {
    return 0;
  }
  const k = build ? BELL.fem : 1;
  let least = Infinity;
  for (const p of RIM) {
    const [x] = bend(p, UP, e);
    const w = turn(q, x);
    const d = [0, 1, 2].map(i => w[i] * k + t[i] - o[i]);
    // To the stock's middle line, from the grip back to its butt.
    const s = Math.min(Math.max(-(d[0] * ahead[0] + d[1] * ahead[1] + d[2] * ahead[2]), 0), butt);
    least = Math.min(least, Math.hypot(...d.map((c, i) => c + ahead[i] * s)));
  }
  return most * ease(span(least, near[1], near[0]));
};
