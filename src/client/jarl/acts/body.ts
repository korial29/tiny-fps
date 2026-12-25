// The Jarl's body as his acts pose it (docs/JARL.md): the Dictator's list of numbers a part
// (dictator/acts/body.ts), on his own bones, his arms their own way: a hand goes where it is told, or
// both of them round the haft of his axe, turned no further than wrists and forearms turn.
import { arc, ik, reach } from '../../body/reach';
import { hinged } from '../../body/wield';
import { frame } from '../../gait/maths';
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { inv } from '../../body/constants';
import { ease } from '../../shape/ease';
import { along, quatOf } from '../../shape/vec';
import { nlerp, planted, v3 } from '../../dictator/acts/body';
import type { Frame } from '../../dictator/acts/body';
import { JARL_BONES } from '../rest';
import { fist } from '../stand';
import { BONES, FOLLOW, HAFT, TURNS } from './data';
import { between, followed, stopped } from './follow';
import type { Turning } from './follow';

/**
 * A stance, metres in his own frame (x to his right, y up from the floor, -z ahead) and radians, his
 * trunk and his legs as Body has them. `armR`, `armL`: the wrist's place, how much of it is told from the
 * shoulder (1) rather than from his feet (0), the way the elbow goes, how the fingers leave the
 * forearm's way, the way the thumb goes. `axe`: how much his right hand holds the axe (0 to 1): its
 * place is then the haft's in the fist; the way to the axe's head, the way its edge goes, and how much
 * the axe rests on the floor by its lower end. `grip`: how much his left hand holds the haft too, and how far
 * toward the head from the right one; how much lower on the haft than its usual place his right one is.
 */
export interface Stance extends Frame {
  armL: number[];
  armR: number[];
  axe: number[];
  grip: number[];
}

const bound = (v: number, [lo, hi]: readonly number[]) => Math.max(lo, Math.min(hi, v));
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, 1];

/** The hand whose fingers go along `f` and its thumb as near to `t` as that lets it. */
const handOf = (f: Vec3, t: Vec3): Quat => {
  const thumb = unit(along(t, f, -dot(t, f)));
  return frame(unit(cross(f, thumb)), f);
};
/** The hand round a haft whose head is along `g`, its knuckles as near to `e` as that lets them. */
const round = (g: Vec3, e: Vec3): Quat => {
  const f = unit(along(e, g, -dot(e, g)));
  return frame(unit(cross(f, g)), f);
};

/** How his elbows and his hands were turned a moment ago (`T`, seconds of his clock), right then left (follow.ts). */
export interface Ways {
  T: number;
  elbow: (Vec3 | undefined)[];
  swing: (Turning | undefined)[];
  hand: (Turning | undefined)[];
  roll: number[];
}
export const ways = (): Ways => ({
  T: -1,
  elbow: [undefined, undefined],
  swing: [undefined, undefined],
  hand: [undefined, undefined],
  roll: [0, 0],
});

/** The hand `h` of the arm from the elbow `b` to the wrist `c`, the shoulder at `a`, no further turned on them than one goes. */
const human = (h: Quat, i: number, a: Vec3, b: Vec3, c: Vec3, was: Ways): Quat => {
  const sd = i ? -1 : 1;
  let hand = h;
  let from = turn(inv(hand), unit(sub(b, c)));
  const ulnar = Math.atan2(from[2], from[1]);
  hand = mul(hand, axis(X, ulnar - bound(ulnar, TURNS.wrist)));
  from = turn(inv(hand), unit(sub(b, c)));
  const bent = Math.atan2(sd * from[0], from[1]);
  hand = mul(hand, axis(Z, sd * (bound(bent, TURNS.bend) - bent)));
  const [ua, fa] = [unit(sub(b, a)), unit(sub(c, b))];
  if (dot(ua, fa) < 0.985) {
    const neutral = cross(unit(cross(ua, fa)), fa);
    const thumb = turn(hand, [0, 0, -1]);
    let roll = Math.atan2(dot(cross(neutral, thumb), fa), dot(neutral, thumb));
    // Turned half round, it could stop at either end: the one it is at.
    if (Math.abs(roll) > 2.2 && roll * was.roll[i] < 0) {
      roll += roll < 0 ? 2 * Math.PI : -2 * Math.PI;
    }
    was.roll[i] = roll;
    const [lo, hi] = TURNS.roll;
    hand = mul(axis(fa, (sd > 0 ? bound(roll, [-hi, -lo]) : bound(roll, [lo, hi])) - roll), hand);
  }
  return hand;
};

/** From the wrist of a hand turned by `q` to what its fist holds: his right hand's (0), his left one's (1). */
const palm = (q: Quat, i: number): Vec3 => turn(q, fist(i));

/** `v` turned by `by` radians about the unit `n`. */
const about = (v: Vec3, n: Vec3, by: number): Vec3 => turn(axis(n, by), v);

/** The turn about itself (radians, outward positive on side `sd`) of a bone along `h` bent on into `f`, both in the frame of what it hangs from; `ahead`: where `f` goes unturned, hanging. */
const turned = (h: Vec3, f: Vec3, ahead: Vec3, sd: number): number => {
  const ref = turn(arc([0, -1, 0], h), ahead);
  const [p, q] = [along(ref, h, -dot(ref, h)), along(f, h, -dot(f, h))];
  return sd * Math.atan2(dot(cross(p, q), h), dot(p, q));
};
/** How far past `limits` that turn is; read less and less as the bone points up, where it has no sense. */
const past = (r: number, up: number, [lo, hi]: readonly number[]): number => {
  const over = r < lo ? lo - r : Math.max(0, r - hi);
  return Math.max(0, over - 1.8 * Math.max(0, up - 0.72));
};
/**
 * The middle joint's way `pole` of a limb from `a` to `c`, swung about that line until the limb is in range
 * (`off(pole)`: how far out it is), the shorter way round.
 */
const eased = (pole: Vec3, line: Vec3, off: (pole: Vec3) => number, was?: Vec3): Vec3 => {
  if (off(pole) <= 0) {
    return pole;
  }
  const n = unit(line);
  let [best, least] = [pole, off(pole)];
  const first = was && dot(cross(pole, was), n) < 0 ? -1 : 1;
  for (let k = 1; k <= 9; k++) {
    for (const sd of [first, -first]) {
      const at = about(pole, n, sd * k * 0.2);
      const out = off(at);
      if (out < least) {
        [best, least] = [at, out];
      }
      if (out <= 0) {
        // Just far enough.
        let [lo, hi] = [(k - 1) * 0.2, k * 0.2];
        for (let i = 0; i < 6; i++) {
          const mid = (lo + hi) / 2;
          if (off(about(pole, n, sd * mid)) > 0) {
            lo = mid;
          } else {
            hi = mid;
          }
        }
        return about(pole, n, sd * hi);
      }
    }
  }
  return best;
};

/** How much of his leg's length he stands on at most; from his ankle to the ball of his foot, metres; an ankle asked this low is a foot on the floor, this high one in the air. */
const STRIDE = 0.985;
const HEEL = 0.2;
const LIFTED = [0.1, 0.22] as const;
const over = (v: number, [a, z]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (v - a) / (z - a)));
/** `b` with its feet where his legs reach the floor and its knees swung to where his hips let them. */
const striding = (live: Pose, asked: Stance): ReturnType<typeof planted> => {
  // Overshot, a knee is no more on the floor than on it, nor less than off it.
  const knelt = (l: number[]) => l.map((v, i) => (i === 7 ? bound(v, [0, 1]) : v));
  let b = { ...asked, legL: knelt(asked.legL), legR: knelt(asked.legR) };
  const told = b;
  let first = planted(live, b, BONES);
  // A foot he has left too far behind his hips drags along the floor, it does not come off it.
  for (const [leg, j] of [
    ['legL', J.THIGH_L],
    ['legR', J.THIGH_R],
  ] as const) {
    const l = b[leg];
    const hip = first[1].pos[j];
    const tall = hip[1] - l[1] - HEEL * Math.sin(Math.max(l[6], 0));
    const most = STRIDE * (BONES.thigh + BONES.shin);
    const [x, z] = [l[0] - hip[0], l[2] - hip[2]];
    const far = Math.hypot(x, z);
    const free = Math.sqrt(Math.max(most ** 2 - tall ** 2, 0.0004));
    if (l[7] < 0.05 && far > free) {
      const k = (1 - free / far) * (1 - over(l[1], LIFTED));
      b = { ...b, [leg]: [l[0] - x * k, l[1], l[2] - z * k, ...l.slice(3)] };
    }
  }
  if (b !== told) {
    first = planted(live, b, BONES);
  }
  const [q, s] = first;
  const frameOf = inv(q.rot[J.PELVIS]);
  let own: Stance | undefined;
  for (const [leg, j, sd] of [
    ['legL', J.THIGH_L, -1],
    ['legR', J.THIGH_R, 1],
  ] as const) {
    if (b[leg][7] > 0.05) {
      continue;
    }
    const hip = s.pos[j];
    const done = solveLeg(q, j, hip);
    const to = done[1];
    const pole = sub(done[0], hip);
    const off = (at: Vec3) => {
      const [knee, ankle] = ik(hip, to, at, BONES.thigh, BONES.shin);
      const h = turn(frameOf, unit(sub(knee, hip)));
      const f = turn(frameOf, unit(sub(ankle, knee)));
      return dot(h, f) > 0.92 ? 0 : past(turned(h, f, Z, sd), h[1], TURNS.hip);
    };
    const at = eased(pole, sub(to, hip), off);
    if (at !== pole) {
      own ??= { ...b };
      own[leg] = b[leg].slice();
      own[leg].splice(3, 3, ...hip.map((v, i) => v + at[i] * 3));
    }
  }
  return own ? planted(live, own, BONES) : first;
};
/** The knee and the ankle of the leg `j` of `q`, its hip at `hip`. */
const solveLeg = (q: Pose, j: number, hip: Vec3): [Vec3, Vec3] => {
  const r1 = mul(q.rot[J.PELVIS], q.rot[j]);
  const knee = along(hip, turn(r1, [0, -1, 0]), BONES.thigh);
  return [knee, along(knee, turn(mul(r1, q.rot[j + 1]), [0, -1, 0]), BONES.shin)];
};
/** The shortest his arm folds, shoulder to wrist: his elbow no further shut than an elbow goes. */
const SHUT = Math.sqrt(
  BONES.upper ** 2 + BONES.fore ** 2 + 2 * BONES.upper * BONES.fore * Math.cos(TURNS.elbow),
);

/** The frame of a limb that goes along `line`, bent toward `pole`: its y back along it, its z toward the bend. */
const armOf = (line: Vec3, pole: Vec3): Quat => {
  const z = unit(along(pole, line, -dot(pole, line)));
  const y = line.map(v => -v) as Vec3;
  return quatOf([cross(y, z), y, z.map(v => -v) as Vec3]);
};

/** The pose of `b` where `live` stands and as it faces, on his own bones. */
export const embody = (live: Pose, b: Stance, was: Ways = ways(), T = 0): Pose => {
  // Told again from nowhere, or after a while: as it is asked.
  const dt = was.T >= 0 && T - was.T < 0.12 && T >= was.T ? T - was.T : Infinity;
  const [q, posed] = striding({ ...live, rest: JARL_BONES }, b);
  let s = posed;
  /** Bends the arm of `j` so that `aim` of its elbow gives the hand and where its wrist goes. */
  const arm = (
    j: number,
    a: number[],
    aim: (elbow: Vec3, to: Vec3, free: Quat) => [Vec3, Quat],
  ) => {
    const i = j === J.ARM_R ? 0 : 1;
    const sd = i ? -1 : 1;
    const root = s.pos[j];
    let pole = v3(a, 4);
    const chest = inv(s.rot[J.CHEST]);
    /** `p`, no nearer his shoulder than his arm folds. */
    const clear = (p: Vec3): Vec3 => {
      // On its way past his shoulder it goes round ahead of it, not through.
      const near = TURNS.round - Math.hypot(...sub(p, root));
      const at = near > 0 ? along(p, unit([sd * 0.5, 0, -1]), 1.1 * near) : p;
      const d = sub(at, root);
      const n = Math.hypot(...d);
      return n < SHUT ? along(root, unit(d), SHUT) : at;
    };
    const before = dt < Infinity ? was.elbow[i] : undefined;
    const off =
      (p: Vec3) =>
      (way: Vec3): number => {
        const [elbow, wrist] = ik(root, p, way, BONES.upper, BONES.fore);
        const h = turn(chest, unit(sub(elbow, root)));
        const f = turn(chest, unit(sub(wrist, elbow)));
        // Nor his arm drawn further back than it goes.
        const back = 2 * Math.max(0, h[2] - TURNS.back);
        return (
          back + (dot(h, f) > 0.92 ? 0 : past(turned(h, f, [0, 0, -1], sd), h[1], TURNS.shoulder))
        );
      };
    /** The elbow's way for a wrist at `p`, his shoulder no further turned than one goes. */
    const swung = (p: Vec3): Vec3 => eased(v3(a, 4), sub(p, root), off(p), before);
    const told = v3(a).map((v, n) => v + a[3] * root[n]) as Vec3;
    let to = clear(told);
    let hand: Quat = [0, 0, 0, 1];
    /** Where the wrist goes for the hand `h` at `at`: his fist holds the haft where it was told. */
    const wristAt = (at: Vec3, h: Quat): Vec3 => {
      const p = palm(h, i);
      return clear(at === told ? at : (at.map((v, k) => v - p[k]) as Vec3));
    };
    let at = told;
    for (let n = 0; n < 5; n++) {
      pole = swung(to);
      const [elbow, wrist] = ik(root, to, pole, BONES.upper, BONES.fore);
      const f = unit(along(unit(sub(wrist, elbow)), v3(a, 7), 1));
      const [where, asked] = aim(elbow, told, handOf(f, v3(a, 10)));
      hand = human(asked, i, root, elbow, wrist, was);
      at = where;
      to = wristAt(at, hand);
    }
    // The elbow's way as a turn of the whole arm, the hand as one of it on the forearm: each goes on from where it was.
    const line = unit(sub(to, root));
    const swingTo = mul(chest, armOf(line, pole));
    const poleOf = (w: Turning) => turn(mul(s.rot[J.CHEST], w.q), [0, 0, 1]);
    let swing = followed(was.swing[i], swingTo, dt);
    if (off(to)(poleOf(swing)) > 0.05) {
      swing = followed(was.swing[i], swingTo, dt, FOLLOW.strained);
    }
    // What it still is past there, no more than its end.
    swing = stopped(swing, mul(chest, armOf(line, eased(poleOf(swing), sub(to, root), off(to)))));
    pole = poleOf(swing);
    const foreOf = (wrist: Vec3) => {
      const [elbow, end] = ik(root, wrist, pole, BONES.upper, BONES.fore);
      return armOf(unit(sub(end, elbow)), pole);
    };
    const fore = foreOf(to);
    const handTo = mul(inv(fore), hand);
    let wrist = followed(was.hand[i], handTo, dt);
    const [bent, end] = ik(root, to, pole, BONES.upper, BONES.fore);
    const posed = mul(fore, wrist.q);
    if (between(human(posed, i, root, bent, end, { ...was, roll: [...was.roll] }), posed) > 0.08) {
      wrist = followed(was.hand[i], handTo, dt, FOLLOW.strained);
    }
    const set = mul(fore, wrist.q);
    const at0 = { ...was, roll: [...was.roll] };
    wrist = stopped(wrist, mul(inv(fore), human(set, i, root, bent, end, at0)));
    for (let n = 0; n < 3; n++) {
      hand = mul(foreOf(to), wrist.q);
      to = wristAt(at, hand);
    }
    reach(q, s, j, to, pole);
    s = solve(q);
    [was.elbow[i], was.swing[i], was.hand[i]] = [pole, swing, wrist];
    q.rot[j + 2] = mul(inv(s.rot[j + 1]), hand);
    hinged(q, j, pole);
    s = solve(q);
  };

  const [holds] = b.axe;
  arm(J.ARM_R, b.armR, (elbow, told, free) => {
    if (holds <= 0) {
      return [told, free];
    }
    let g = unit(v3(b.axe, 1));
    const rests = b.axe[7];
    if (rests > 0) {
      // Let down, its lower end lies on the floor.
      const long = g[1] < 0 ? HAFT.head + b.grip[2] : HAFT.butt - b.grip[2];
      const y = (g[1] < 0 ? -1 : 1) * Math.min(0.97, Math.max(0, told[1] - HAFT.low) / long);
      const flat = Math.hypot(g[0], g[2]) || 1;
      const w = Math.sqrt(1 - y * y) / flat;
      g = unit([
        g[0] + (g[0] * w - g[0]) * rests,
        g[1] + (y - g[1]) * rests,
        g[2] + (g[2] * w - g[2]) * rests,
      ]);
    }
    const on = round(g, unit(along(v3(b.axe, 4), unit(sub(told, elbow)), 0.25)));
    if (holds >= 1) {
      return [[...told], on];
    }
    const hand = nlerp(free, on, holds);
    const p = palm(hand, 0);
    return [told.map((v, k) => v + p[k] * (1 - holds)) as Vec3, hand];
  });

  // Never through the floor: the head, the points of the edge and of the hook, the butt.
  if (holds > 0.5) {
    for (let i = 0; i < 3; i++) {
      const hand = s.rot[J.HAND_R];
      const p = palm(hand, 0);
      const grip = s.pos[J.HAND_R].map((v, k) => v + p[k]) as Vec3;
      const [g, e] = [turn(hand, [0, 0, -1]), turn(hand, [0, -1, 0])];
      let deep = 0;
      let long = 1;
      for (const [far, z] of HAFT.points) {
        const y = far + b.grip[2];
        const under = HAFT.clear - (grip[1] + g[1] * y + e[1] * z);
        if (under > deep) {
          [deep, long] = [under, y];
        }
      }
      if (deep < 0.004) {
        break;
      }
      // Tipped up about the fist, the way that brings that point out.
      const across = unit(cross(g, [0, 1, 0]));
      const by = Math.min(0.5, deep / Math.abs(long)) * Math.sign(long);
      const up = mul(axis(across, by), hand);
      q.rot[J.HAND_R] = mul(inv(s.rot[J.FOREARM_R]), up);
      s = solve(q);
    }
  }

  const far = b.grip[1];
  const hand = s.rot[J.HAND_R];
  const p = palm(hand, 0);
  const grip = s.pos[J.HAND_R].map((v, k) => v + p[k]) as Vec3;
  const g = turn(hand, [0, 0, -1]);
  arm(J.ARM_L, b.armL, (elbow, told, free) => {
    if (b.grip[0] <= 0) {
      return [told, free];
    }
    // As far along the haft as it is told, or slid to where the arm gets to.
    const root = s.pos[J.ARM_L];
    let t = far;
    const mid = dot(sub(root, grip), g);
    const off = Math.hypot(...sub(along(grip, g, mid), root));
    // Past his right fist to the other side of it, his left one lets go and takes hold again; half off, it lets go of a haft that leaves him.
    const held = b.grip[0] * ease(far > 0 ? (far - 0.05) / 0.45 : -far / 0.2);
    const near = ease((HAFT.reach - off) / 0.7);
    const w = held * (near + (1 - near) * Math.min(1, Math.max(held, 0)) ** 4);
    const span = Math.sqrt(Math.max(0, HAFT.reach ** 2 - off * off));
    t = bound(t, [mid - span, mid + span]);
    t = Math.sign(far) * Math.max(HAFT.apart, Math.sign(far) * t);
    const at = along(grip, g, t);
    const on = round(g, unit(sub(at, elbow)));
    const h = nlerp(free, on, w);
    const o = palm(h, 1);
    return [told.map((v, k) => v + o[k] + (at[k] - v - o[k]) * w) as Vec3, h];
  });
  was.T = T;
  return { ...q, at: live.at, yaw: live.yaw };
};
