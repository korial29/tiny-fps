// The lightning that crawls over a body the Tesla gun shocks: strands along his trunk and limbs as
// drawn, on the side the eye sees, and arcs that leap to the ground. A new shape each frame.
import { ROLE } from '../../shared/kit';
import { hunterPose } from '../hunter/animation';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import type { Runner } from '../soldier/types';
import type { Out } from '../verts';
import { DETAIL, GIRTH, SEEN, SKIN, SKIN_FAR } from './constants';
import { strand } from './strand';
import { cross, sub, unit } from '../mesh';
import { LEHMER, lehmer } from '../../shared/maths/rng';

/** The joints a strand runs along, and the body's radius at each, its armour on. */
const LIMBS: [joint: number, r: number][][] = [
  [
    [J.CHEST, 0.2],
    [J.ARM_L, 0.11],
    [J.FOREARM_L, 0.08],
    [J.HAND_L, 0.06],
  ],
  [
    [J.CHEST, 0.2],
    [J.ARM_R, 0.11],
    [J.FOREARM_R, 0.08],
    [J.HAND_R, 0.06],
  ],
  [
    [J.PELVIS, 0.17],
    [J.SHIN_L, 0.1],
    [J.FOOT_L, 0.08],
  ],
  [
    [J.PELVIS, 0.17],
    [J.SHIN_R, 0.1],
    [J.FOOT_R, 0.08],
  ],
];
/** The crown of the head, which has no joint, and its height over the head's in lengths of the neck. */
const [TOP, CROWN] = [-1, 1.9];
const TRUNK: [joint: number, r: number][] = [
  [TOP, 0.06],
  [J.HEAD, 0.15],
  [J.NECK, 0.1],
  [J.CHEST, 0.2],
  [J.SPINE, 0.18],
  [J.PELVIS, 0.18],
];
/** Where the arcs to the ground leave from. */
const LEAPS = [J.SHIN_L, J.SHIN_R, J.HAND_L, J.HAND_R];

const next = lehmer(11);
/** A number in [-1, 1), from a generator of its own. */
const rnd = () => (next() / LEHMER) * 2 - 1;

/** Appends the lightning on the runner `r` as last drawn, shocked `r.shock` hard, at the level `lod`. */
export const electrocute = (out: Out, eye: Vec3, r: Runner, lod: number) => {
  const { p, s, shock: k = 0 } = r;
  if (!s || !k) {
    return;
  }
  // The Hunter's body has bones of its own, and stands out further from them.
  const hunter = r.look?.role === ROLE.HUNTER;
  const pos = hunter ? hunterPose(s.pos, s.rot, [p.x, p.y, p.z], p.yaw) : s.pos;
  const girth = hunter ? GIRTH : 1;
  const floor = p.ground ? p.y : undefined;
  const [kinks, rounds, leaps] = DETAIL[lod];
  // A ribbon stops growing with the distance at 12 m (far()): here it goes on, to be seen at 30.
  const away = Math.hypot(...sub(eye, pos[J.PELVIS]));
  const thick = (0.5 + 0.7 * k) * Math.max(1, away / SEEN);
  // From afar a white core would pale him into the sky: a deep violet alone.
  const layers = lod ? SKIN : SKIN_FAR;
  // The head's joint is at the base of the skull: its crown, as far over it again.
  const [neck, head] = [pos[J.NECK], pos[J.HEAD]];
  const crown = head.map((v, i) => v + (v - neck[i]) * CROWN) as Vec3;
  const at = (j: number) => (j < 0 ? crown : pos[j]);
  const crawl = (chain: [number, number][]) => {
    const line: Vec3[] = [];
    // Round the body from one edge of what is seen of it toward the other.
    let a = rnd() * 1.3;
    for (let i = 0; i < chain.length; i++) {
      const [p, r] = [at(chain[i][0]), chain[i][1]];
      const last = i + 1 == chain.length;
      const [q, rq] = last ? [p, r] : [at(chain[i + 1][0]), chain[i + 1][1]];
      const bone = last ? sub(p, at(chain[i - 1][0])) : sub(q, p);
      const to = unit(sub(eye, p));
      const side = unit(cross(bone, to));
      for (let n = 0; n < (last ? 1 : kinks); n++) {
        a = Math.min(Math.max(a + rnd() * 1.1, -1.5), 1.5);
        const t = n / kinks + (n ? rnd() * 0.15 : 0);
        // Off the skin now and then, by up to half the radius.
        const off = girth * (r + (rq - r) * t) * (1.05 + 0.5 * Math.max(0, rnd()) ** 2);
        const [s, c] = [Math.sin(a) * off, Math.cos(a) * off];
        line.push([
          p[0] + (q[0] - p[0]) * t + side[0] * s + to[0] * c,
          p[1] + (q[1] - p[1]) * t + side[1] * s + to[1] * c,
          p[2] + (q[2] - p[2]) * t + side[2] * s + to[2] * c,
        ]);
      }
    }
    strand(out, line, layers, () => thick, eye, 0.55);
  };
  LIMBS.forEach(crawl);
  for (let i = 0; i < rounds; i++) {
    crawl(TRUNK);
  }
  for (let i = 0; i < leaps && floor !== undefined; i++) {
    if (rnd() > k - 0.4) {
      continue;
    }
    const a = pos[LEAPS[Math.floor((rnd() + 1) * 2)]];
    const [x, z] = [a[0] + rnd() * 0.7, a[2] + rnd() * 0.7];
    const line = [a];
    for (let n = 1; n < 4; n++) {
      const t = n / 4;
      line.push([
        a[0] + (x - a[0]) * t + rnd() * 0.08,
        a[1] + (floor - a[1]) * t,
        a[2] + (z - a[2]) * t + rnd() * 0.08,
      ]);
    }
    line.push([x, floor + 0.02, z]);
    strand(out, line, layers, () => 1.5 * thick, eye, 0.8);
  }
};
