// What a pose touches, metres: the support hand on a long gun's fore-end, the knees over the feet
// (no knock-knees), the soles and joints over the floor, the forearms, the hands, the shins and a
// held gun clear of the trunk, the legs clear of each other. Each check gives a violation when
// out of its bound in data.ts; the caller says what the pose holds and where its floor is.
import { FLAK_HOLD } from '../../soldier/data/carry';
import { RIFLE_HOLD } from '../../gun/data/rifle';
import { LONG_HOLD } from '../../gun/kinds';
import { axes, foregrip, grip } from '../../gun/reload';
import { add, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Solved } from './angles';
import { BARREL, CONTACT, CONTACT_MARGIN, FINGERS, RADII, SOLE } from './data';
import { outOf } from './limits';
import type { Violation } from './limits';

/** What the pose is checked with. */
export interface Context {
  /**
   * The height of the floor the body stands on, under (x, z): -Infinity where (x, z) is not over
   * it (a wall, a ledge, a hurdle the limb touches from the side). Absent: no floor check.
   */
  floor?: (x: number, z: number) => number;
  /** The kind (kindOf()) of the long gun in the right hand whose fore-end the left hand holds. */
  fore?: number;
  /** The reload's progress (swapOf()) of that gun: the flak shotgun's fore-end tips with it. */
  swap?: number;
  /** The kind of the gun in the right hand, held out of its holster: its barrel must clear the body. */
  gun?: number;
  /** It is the ninja's crossbow, held as the rifle but by its own fore stock. */
  crossbow?: boolean;
}

/** The point at `k` (0 to 1) from `a` to `b`. */
const at = (a: Vec3, b: Vec3, k: number): Vec3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** The least distance between the segments a0-a1 and b0-b1 (the closest points, clamped to both). */
export const between = (a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3): number => {
  const [d1, d2, r] = [sub(a1, a0), sub(b1, b0), sub(a0, b0)];
  const [a, e, f] = [dot(d1, d1), dot(d2, d2), dot(d2, r)];
  let [s, t] = [0, 0];
  if (a < 1e-12 && e < 1e-12) {
    return Math.hypot(...r);
  }
  if (a < 1e-12) {
    t = clamp01(f / e);
  } else {
    const c = dot(d1, r);
    if (e < 1e-12) {
      s = clamp01(-c / a);
    } else {
      const b = dot(d1, d2);
      const den = a * e - b * b;
      s = den > 1e-12 ? clamp01((b * f - c * e) / den) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        [t, s] = [0, clamp01(-c / a)];
      } else if (t > 1) {
        [t, s] = [1, clamp01((b - c) / a)];
      }
    }
  }
  return Math.hypot(...sub(at(a0, a1, s), at(b0, b1, t)));
};

/** The joints' names, lower case, by index (JOINT). */
const NAMES = Object.keys(J).map(n => n.toLowerCase());

/** A capsule: a segment and its radius. */
type Capsule = [Vec3, Vec3, number];

/** Every contact of the pose `s` out of its bound. */
export const contacts = (s: Solved, c: Context = {}): Violation[] => {
  const out: Violation[] = [];
  // Past its bound by more than CONTACT_MARGIN only.
  const add1 = (v?: Violation) => v && v.over > CONTACT_MARGIN && out.push(v);
  const P = s.pos;
  const off = (j: number, v: Vec3): Vec3 => add(P[j], turn(s.rot[j], v));

  // The support hand round the fore-end: its palm where carry.ts puts it (fore() in gun/reload.ts).
  if (c.fore !== undefined) {
    const [fore, , up] = foregrip(P[J.HAND_R], s.rot[J.HAND_R], c.fore, c.swap ?? -1, c.crossbow);
    const [len, palm] = c.fore == 4 ? FLAK_HOLD : up ? RIFLE_HOLD : LONG_HOLD;
    const q = s.rot[J.HAND_L];
    const [fing, back] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
    const hand = [0, 1, 2].map(i => P[J.HAND_L][i] + fing[i] * len + back[i] * palm) as Vec3;
    add1(outOf('grip.L', 'gap', Math.hypot(...sub(hand, fore)), [0, CONTACT.grip], 'm'));
  }

  // The knees over the feet, on the pelvis's line across: each knee no further in than the line
  // from its hip to its ankle, and the two no closer together than the ankles or the hips.
  const across = turn(s.rot[J.PELVIS], [1, 0, 0]);
  const legs = [
    [-1, J.THIGH_L, J.SHIN_L, J.FOOT_L],
    [1, J.THIGH_R, J.SHIN_R, J.FOOT_R],
  ] as const;
  for (const [side, hip, knee, ankle] of legs) {
    const line = sub(P[ankle], P[hip]);
    const k = clamp01(dot(sub(P[knee], P[hip]), line) / (dot(line, line) || 1));
    const inward = -side * dot(sub(P[knee], at(P[hip], P[ankle], k)), across);
    add1(outOf(`knee.${side < 0 ? 'L' : 'R'}`, 'knock', inward, [-Infinity, CONTACT.knock], 'm'));
  }
  const knees = dot(sub(P[J.SHIN_R], P[J.SHIN_L]), across);
  const ankles = dot(sub(P[J.FOOT_R], P[J.FOOT_L]), across);
  const hips = dot(sub(P[J.THIGH_R], P[J.THIGH_L]), across);
  // A wide stance has the knees inside the feet, but not inside the hips too.
  add1(outOf('knees', 'narrow', Math.min(hips, ankles) - knees, [-Infinity, CONTACT.gap], 'm'));

  // Over the floor it stands on: the heels and the balls of the feet, and every joint.
  if (c.floor) {
    const under = (q: Vec3) => c.floor!(q[0], q[2]) - q[1];
    for (const [k, foot] of [
      ['L', J.FOOT_L],
      ['R', J.FOOT_R],
    ] as const) {
      SOLE.forEach((o, i) =>
        add1(
          outOf(
            `foot.${k}`,
            i ? 'ball' : 'heel',
            under(off(foot, [...o])),
            [-Infinity, CONTACT.sole],
            'm',
          ),
        ),
      );
    }
    let deep = -Infinity;
    let which = 0;
    P.forEach((q, j) => {
      const d = under(q);
      [deep, which] = d > deep ? [d, j] : [deep, which];
    });
    add1(outOf(NAMES[which], 'under', deep, [-Infinity, CONTACT.joint], 'm'));
  }

  // Clear of the trunk and of each other: how far each pair of capsules sinks into each other.
  const chest: Capsule = [P[J.SPINE], P[J.NECK], RADII.chest];
  const belly: Capsule = [P[J.PELVIS], P[J.SPINE], RADII.belly];
  const head = off(J.HEAD, [0, 0.1, -0.02]);
  const skull: Capsule = [head, head, RADII.head];
  const sink = (name: string, dof: string, a: Capsule, b: Capsule) =>
    add1(
      outOf(
        name,
        dof,
        a[2] + b[2] - between(a[0], a[1], b[0], b[1]),
        [-Infinity, CONTACT.sink],
        'm',
      ),
    );
  for (const [k, fore, hand] of [
    ['L', J.FOREARM_L, J.HAND_L],
    ['R', J.FOREARM_R, J.HAND_R],
  ] as const) {
    const arm: Capsule = [P[fore], P[hand], RADII.forearm];
    const palm: Capsule = [P[hand], off(hand, [0, -FINGERS, 0]), RADII.hand];
    sink(`forearm.${k}`, 'in chest', arm, chest);
    sink(`forearm.${k}`, 'in belly', arm, belly);
    sink(`hand.${k}`, 'in chest', palm, chest);
    sink(`hand.${k}`, 'in belly', palm, belly);
  }
  const thigh = (a: number, b: number): Capsule => [P[a], P[b], RADII.thigh];
  const shin = (a: number, b: number): Capsule => [P[a], P[b], RADII.shin];
  const [tl, tr] = [thigh(J.THIGH_L, J.SHIN_L), thigh(J.THIGH_R, J.SHIN_R)];
  const [sl, sr] = [shin(J.SHIN_L, J.FOOT_L), shin(J.SHIN_R, J.FOOT_R)];
  // The thighs touch at the top, where both leave the pelvis: from a third of the way down.
  const low = (t: Capsule): Capsule => [at(t[0], t[1], 0.35), t[1], t[2]];
  sink('thighs', 'cross', low(tl), low(tr));
  sink('shins', 'cross', sl, sr);
  sink('shin.L', 'in thigh.R', sl, low(tr));
  sink('shin.R', 'in thigh.L', sr, low(tl));
  sink('shin.L', 'in chest', sl, chest);
  sink('shin.R', 'in chest', sr, chest);

  // A gun out in the right hand: its barrel, from in front of the hand to the muzzle, clear of the
  // trunk and of the head.
  if (c.gun !== undefined) {
    const q = s.rot[J.HAND_R];
    const g = grip(P[J.HAND_R], q, c.gun);
    const f = axes(q, c.gun)[2];
    const barrel: Capsule = [
      at(g, add(g, f), 0.08),
      at(g, add(g, f), BARREL[c.gun] ?? 0.5),
      RADII.gun,
    ];
    sink('gun', 'in chest', barrel, chest);
    sink('gun', 'in belly', barrel, belly);
    sink('gun', 'in head', barrel, skull);
  }
  return out;
};
