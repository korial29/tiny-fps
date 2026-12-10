// The ninja's throws (the user, 2026-12-01; a human throw, 2026-12-03), in his own view and as the
// others see him: one motion per weapon, the right hand's path keyed on the seconds since the click
// that wound it up (wind.ts). The projectile leaves at the end of the wind-up (shared/ninja/throw.ts),
// so each motion has its anticipation (the arm drawn back, the wrist cocked, easing in), a whip that
// speeds up to the release, a loose follow-through that slows down past it, a short pause and an
// unhurried way back to the hold:
// - the shuriken: a flat backhand flick across the body, cocked before the left of the chest;
// - the bomb and the smoke bomb (G with the bombs), lobbed overhand and tossed underhand (bomb/).
// The kusarigama's chain has its own arms (kusarigama/arms.ts).
// A throw clicked before the last has settled fades in from it, so a stream does not pop. A bomb's
// charged throw (the user, 2026-12-10) draws the cocked hand further back with its charge (drawn()).
import { HAND, SMOKE_MARK, cockOf, windOf } from '../../shared/ninja/throw';
import type { PlayerState } from '../../shared/types';
import { wield } from '../body/wield';
import { ease, span } from '../gun/reload';
import { add, basis, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, slerp, solve } from '../rig';
import type { Pose } from '../rig';
import { flow } from './bomb/flow';
import { BALL, SEEN } from './bomb/motions';
import { PACE, releaseOf } from './motion';
import type { Motion } from './motion';
import { DRAWN, THROWN, throwHand } from './wind';
import type { Wind } from './clock';
import {
  AHEAD,
  BENT,
  COUNTER,
  DROP,
  FREE,
  FREE_ELBOW,
  GONE,
  GRIP,
  HOMING,
  LAG,
  SEEN_SHURIKEN,
  UNTAKEN,
  PACED_IN,
  PACED_OUT,
  COUNTERING_START,
  COUNTERING_BACK,
  DRAWN_OWN,
  DRAWN_SEEN,
} from './data/throw';

// The others' view of the throws, from the eye along the look: bigger than the own, as they read at
// a distance.
const MOTIONS: Record<number, Motion> = {
  [THROWN.SHURIKEN]: SEEN_SHURIKEN,
  [THROWN.BOMB]: SEEN.BOMB,
  [THROWN.SMOKE]: SEEN.SMOKE,
  [DRAWN]: SEEN.DRAW,
};

/** The weapon of `p`'s throws (THROWN), -1 for none (the yumi, the fists, the katana); the smoke bomb while `w` throws one. */
export const thrownOf = (p: PlayerState, w?: Wind): number => {
  const hand = throwHand(p);
  return hand == THROWN.BOMB && w?.kind == THROWN.SMOKE && w.t < Infinity ? THROWN.SMOKE : hand;
};

/** A throw at one moment: how much of the right arm it takes, its hand, pole and the hand's axis. */
export interface Throw {
  kind: number;
  w: number;
  hand: Vec3;
  pole: Vec3;
  /** Whether the weapon is still in the hand: before the release. */
  before: boolean;
  /** Whether the weapon has left the hand, until the hand is on its way back to its hold. */
  gone: boolean;
  /** The handle's way through the fist, camera space; the thumb's, for a hand round a ball. */
  axis: Vec3;
  /** The fingers' way from the wrist, for a hand round a ball (Key). */
  fing?: Vec3;
  /** The seconds since the click, and the motion played. */
  since: number;
  motion: Motion;
  /** The bombs' draw from the sash as they come to hand, not a throw. */
  draw: boolean;
}

/** A Catmull-Rom curve through b and c, `e` of the way from b, a before and d after them. */
const spline = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, e: number): Vec3 =>
  [0, 1, 2].map(i => {
    const [m1, m2] = [(c[i] - a[i]) / 2, (d[i] - b[i]) / 2];
    const [e2, e3] = [e * e, e * e * e];
    return (
      (2 * e3 - 3 * e2 + 1) * b[i] +
      (e3 - 2 * e2 + e) * m1 +
      (-2 * e3 + 3 * e2) * c[i] +
      (e3 - e2) * m2
    );
  }) as Vec3;

/** How a leg runs (PACE): `x` of its time to the share of its way. */
const paced = (pace: number | undefined, x: number) =>
  pace == PACE.IN
    ? x * x * (PACED_IN[0] + PACED_IN[1] * x)
    : pace == PACE.OUT
      ? 1 - (1 - x) ** PACED_OUT
      : ease(x);

/**
 * The way back to the hold: out of the pause a little quicker than it lands, so it settles in
 * rather than stops (an ease whose end is longer than its start).
 */
export const homing = (x: number) => ease(Math.min(1, Math.max(0, x)) ** HOMING);

/** The keys of a motion that runs as one curve, as flow() reads them. */
const curves = new WeakMap<Motion, number[][]>();
const beats = (m: Motion) => {
  let c = curves.get(m);
  if (!c) {
    c = m.keys.map(k => [k[0], ...k[1], ...k[2], ...k[3]!, ...k[5]!]);
    curves.set(m, c);
  }
  return c;
};

const at = (m: Motion, t: number): [Vec3, Vec3, number, Vec3, Vec3?] => {
  const k = m.keys;
  if (m.trail) {
    const v = flow(beats(m), t);
    const w = ease(span(t, 0, m.in)) * (1 - homing(span(t, m.out[0], m.out[1])));
    const n = (i: number) => v.slice(i, i + 3) as Vec3;
    return [n(0), n(3), w, unit(n(6)), unit(n(9))];
  }
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) {
    i++;
  }
  const x = span(t, k[i][0], k[i + 1][0]);
  const w = ease(span(t, 0, m.in)) * (1 - homing(span(t, m.out[0], m.out[1])));
  const e = paced(k[i + 1][4], x);
  const key = (j: number) => k[Math.max(0, Math.min(k.length - 1, j))];
  const on = (n: 1 | 2) => spline(key(i - 1)[n], k[i][n], k[i + 1][n], key(i + 2)[n], e);
  const way = (ax: (n: number) => Vec3) => unit(spline(ax(i - 1), ax(i), ax(i + 1), ax(i + 2), e));
  const fing = k[0][5] && way(n => key(n)[5]!);
  return [on(1), on(2), w, way(n => key(n)[3] ?? GRIP), fing];
};

/**
 * The time in the motion `m` of `t` seconds from the click of `w`'s throw: a wind-up shorter than
 * the motion's (the next of a held stream of shuriken) plays its anticipation faster, so that the
 * hand lets go on the release; after it, the motion's own time.
 */
const timeOf = (m: Motion, w: Wind, t: number) =>
  w.release > 0 && t < w.release ? (t * m.release) / w.release : t - w.release + m.release;

/** Where the cock of a bomb's wind-up falls, as a share of the wind-up, by THROWN. */
const COCKED: Readonly<Record<number, number>> = {
  [THROWN.BOMB]: cockOf(0) / windOf(HAND.BOMB, 0),
  [THROWN.SMOKE]: cockOf(SMOKE_MARK) / windOf(HAND.BOMB, SMOKE_MARK),
};

/**
 * `hand` drawn further back by the charge of `w`'s bomb throw of `kind` at `since` in the motion
 * `m`: all of it at the cock, none by the release, the whip taking it forward.
 */
const drawn = (hand: Vec3, kind: number, m: Motion, w: Wind, since: number, own: boolean): Vec3 => {
  const by = (own ? DRAWN_OWN : DRAWN_SEEN)[kind];
  if (!by || !w.draw || since >= m.release) {
    return hand;
  }
  const k = w.draw * (1 - ease(span(since, COCKED[kind] * m.release, m.release)));
  return [hand[0] + by[0] * k, hand[1] + by[1] * k, hand[2] + by[2] * k];
};

/**
 * `p`'s throw as `w` has it (wind.ts): undefined once it is over or when the weapon in hand is not
 * thrown.
 */
export const throwOf = (
  p: PlayerState,
  w: Wind,
  /** The own view's motions (grip.ts OWN), or the others' view of them. */
  motions: Record<number, Motion> = MOTIONS,
): Throw | undefined => {
  const kind = thrownOf(p, w);
  const m = w.draw ? motions[DRAWN] : motions[kind];
  if (!m || kind != w.kind) {
    return undefined;
  }
  const own = motions !== MOTIONS;
  if (w.t == Infinity && w.after < DROP) {
    // Dropped in its wind-up: back to the hold from where it had got to.
    const t = timeOf(m, w, w.drop);
    const [hand, pole, wt, axis, fing] = at(m, t);
    const back = 1 - homing(w.after / DROP);
    return {
      kind,
      w: wt * back,
      hand: drawn(hand, kind, m, w, t, own),
      pole,
      before: true,
      gone: false,
      axis,
      fing,
      since: t,
      motion: m,
      draw: false,
    };
  }
  const since = timeOf(m, w, w.t);
  if (!(since < m.out[1])) {
    return undefined;
  }
  let [hand, pole, wt] = at(m, since);
  // The wrist a moment behind the arm.
  let [, , , axis, fing] = at(m, Math.max(0, since - (m.trail ?? LAG)));
  // Clicked through the draw from the sash: faded in from the draw.
  const from = w.cut ? motions[DRAWN] : m;
  const before = w.cut ? w.before : timeOf(m, w, w.before);
  if (since < m.fade && before + since < from.out[1]) {
    // Faded in from the throw before, where it had got to.
    const [h0, p0, w0, a0, f0] = at(from, before + since);
    const c = ease(since / m.fade);
    [hand, pole, wt, axis] = [
      mix(h0, hand, c),
      mix(p0, pole, c),
      w0 + (wt - w0) * c,
      mix(a0, axis, c),
    ];
    fing = fing && f0 && mix(f0, fing, c);
  }
  return {
    kind,
    w: wt,
    hand: drawn(hand, kind, m, w, since, own),
    pole,
    before: since < m.release,
    gone: since >= m.release && since < (m.grab ?? m.out[0] + GONE),
    axis,
    fing,
    since,
    motion: m,
    draw: !!m.draw,
  };
};

/** Where the hand of `p`, his head at `head`, lets go of a throw of `kind`, as the others see him. */
export const letGo = (p: PlayerState, head: Vec3, kind: number): Vec3 => {
  const [x, u, f] = basis(p.yaw, p.pitch);
  const [a, b, c] = releaseOf(MOTIONS[kind] ?? MOTIONS[THROWN.BOMB]);
  return head.map((v, i) => v + x[i] * a + u[i] * b + f[i] * (c + AHEAD)) as Vec3;
};

/**
 * How far the left hand counters a throw of `m` at `t` (0 to 1): drawn back through the wind-up a
 * moment after the right begins, held through the release and the pause, back with the right hand.
 */
export const counterOf = (m: Motion, t: number): number =>
  // A draw keeps the left hand to its own balance (bomb/trunk.ts).
  +!m.draw *
  ease(span(t, COUNTERING_START, m.release + COUNTERING_START)) *
  (1 - homing(span(t, m.out[0] + COUNTERING_BACK[0], m.out[1] + COUNTERING_BACK[1])));

/**
 * Puts the left arm of `q`, `take` of the way, loose before the belly while the right hand has a
 * weapon to throw, drawn back `counter` of the way: from `eye` in the body's level frame `[x, u, f]`
 * (right, up, forward). `by` is a bomb's throw's instead (bomb/trunk.ts balance()).
 */
export const freeLeft = (
  q: Pose,
  eye: Vec3,
  [x, u, f]: Vec3[],
  take: number,
  counter = 0,
  by?: Vec3,
) => {
  if (take < UNTAKEN) {
    return;
  }
  const to = (v: Vec3): Vec3 => [0, 1, 2].map(i => x[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const held = { ...q, rot: q.rot.slice() };
  // The hand's axis across the body, the elbow down and out.
  const off = by ?? mix([0, 0, 0], COUNTER, counter);
  const hand = add(FREE, off);
  wield(held, solve(held), J.ARM_L, add(eye, to(hand)), unit(add(x, f)), to(FREE_ELBOW));
  for (const j of [J.ARM_L - 1, J.ARM_L, J.ARM_L + 1, J.ARM_L + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], take);
  }
};

/**
 * Puts the right arm of `q` on the throw `th`, `take` of the way, the hand `th.hand` from `eye` in
 * the frame `[x, u, f]` (right, up, forward in the world).
 */
export const throwArm = (q: Pose, th: Throw, eye: Vec3, [x, u, f]: Vec3[], take: number) => {
  const w = th.w * take;
  if (w < UNTAKEN) {
    return;
  }
  const to = (v: Vec3): Vec3 => [0, 1, 2].map(i => x[i] * v[0] + u[i] * v[1] + f[i] * v[2]) as Vec3;
  const held = { ...q, rot: q.rot.slice() };
  // The hand's axis: up as a gun's grip, leaning the way it throws, unless the motion says.
  const [at, g, pole] = [add(eye, to(th.hand)), unit(to(th.axis)), to(th.pole)];
  if (th.fing) {
    // Round a ball, the hand turned as the motion says, the shoulder coming after it.
    const fing = unit(to(th.fing));
    wield(held, solve(held), J.ARM_R, at, g, pole, fing, BALL.at, [0, 1], false, true, BENT);
  } else {
    wield(held, solve(held), J.ARM_R, at, g, pole);
  }
  for (const j of [J.ARM_R - 1, J.ARM_R, J.ARM_R + 1, J.ARM_R + 2]) {
    q.rot[j] = slerp(q.rot[j], held.rot[j], w);
  }
};
