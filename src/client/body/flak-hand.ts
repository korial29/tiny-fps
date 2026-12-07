// The own left hand round the flak shotgun's two new shells in first person (the user,
// 2026-12-02: "the hand is completely frozen and stiff when it inserts the shells"): it holds
// them from the pouch to the breech, lines them up with the chambers with the wrist, rolls onto
// their heads to push them home and lets go; and a slight float of the hand and the open gun
// through the reload. No DOM.
import { ease, span } from '../shape/ease';
import { FLAK_STEPS, shellsOut } from '../gun/flak';
import { add, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { keyed } from './keyed';
import { across, along } from './reach';
import { rotate } from './wield';
import {
  COME,
  DRIFT,
  FLAK_HIP,
  FLAK_PINCH,
  FLAK_SWAY,
  HANG_DROP,
  LIFT_OFF,
  LINE_UP,
  LOCK_IN,
  LOCK_OUT,
  SWAY_IN,
  SWAY_OUT,
  TURN_OFF,
} from './data/flak';

// The names importers take from here.
export { FLAK_PINCH, FLAK_SWAY, FLAK_HIP } from './data/flak';

/**
 * A smooth drift in [-1, 1] at `sp` of a reload, its channel `i` its own: three sines of the share
 * at incommensurate rates (1.7, 2.9 and 4.6 turns a reload), never Date or random, so that the
 * same moment of a reload always looks the same.
 */
export const drift = (sp: number, i: number): number => {
  const t = 2 * Math.PI * sp;
  const [a, b, c] = DRIFT;
  return (
    a[0] * Math.sin(a[1] * t + a[2] * i) +
    b[0] * Math.sin(b[1] * t + b[2] * i + b[3]) +
    c[0] * Math.sin(c[1] * t + c[2] * i + c[3])
  );
};

/** How much of the float is on at `sp` of a reload (-1 none): none at its very start and end. */
export const swayed = (sp: number): number =>
  sp < 0
    ? 0
    : ease(span(sp, SWAY_IN[0], SWAY_IN[1])) * (1 - ease(span(sp, SWAY_OUT[0], SWAY_OUT[1])));

/**
 * The shells' turn off the chambers' line at `sp` (before BROUGHT), radians [about their right,
 * about their axis]: full on the way, then lined up by the wrist in the last 0.08 of the way,
 * overshooting a little and settling at nothing at BROUGHT, its rate nothing there.
 */
const tilted = (sp: number): [number, number] => {
  const { taken: TAKEN, brought: BROUGHT } = FLAK_STEPS;
  if (sp < TAKEN || sp >= BROUGHT) {
    return [0, 0];
  }
  const u = span(sp, BROUGHT - LINE_UP, BROUGHT);
  const k = ease(span(sp, TAKEN, TAKEN + TURN_OFF)) * (1 - u) ** 2 * (1 - FLAK_PINCH.over * u);
  return [FLAK_PINCH.tilt[0] * k, FLAK_PINCH.tilt[1] * k];
};

/** Its way between the fore-end at `fore` and there, `k` of it gone: straight down off the wood, then away. */
export const flakHung = (fore: Vec3, k: number): Vec3 =>
  [k ** HANG_DROP, k, k ** HANG_DROP].map((w, i) => fore[i] + (FLAK_HIP[i] - fore[i]) * w) as Vec3;
/** Where the middle of the shells' heads is at `sp` on its way from `pouch` to `seat`, the chambers (world; `view` turns the view's vectors into it). */
export const flakCarry = (sp: number, pouch: Vec3, seat: Vec3, view: (v: Vec3) => Vec3): Vec3 => {
  const { taken, brought } = FLAK_STEPS;
  const keys = [
    [taken, ...pouch],
    ...COME.map(([t, ...o]) => [t, ...add(seat, view(o as Vec3))]),
    [brought, ...seat],
  ];
  return keyed(keys, sp) as Vec3;
};

/** `v` in the frame `ax`: the sum of its axes by `v`'s terms. */
const inFrame = (v: Vec3, ax: Vec3[]): Vec3 =>
  [0, 1, 2].map(i => ax[0][i] * v[0] + ax[1][i] * v[1] + ax[2][i] * v[2]) as Vec3;

/**
 * The left hand round the shells whose heads' middle is `foot` and axes `ax` ([right, up,
 * forward], in the frame `view` turns the view's vectors into) at `sp` of a reload: the shells'
 * own frame turned by the wrist on the way and floated (`shells`, for the carried pair), the
 * hand's grip point, the fingers' way, the palm's normal and the fingers' curl.
 */
export const flakGrip = (
  foot: Vec3,
  ax: Vec3[],
  sp: number,
  view: (v: Vec3) => Vec3 = v => v,
): { shells: [Vec3, Vec3[]]; at: Vec3; f: Vec3; n: Vec3; curl: number } => {
  const { n: n0, f: f0, at: a0, lift, push, curl, open, flex, deep } = FLAK_PINCH;
  const { home, brought: BROUGHT } = FLAK_STEPS;
  // Locked to the shells while they are pushed home: the float only before and after.
  const lock =
    ease(span(sp, BROUGHT - LOCK_IN, BROUGHT)) *
    (1 - ease(span(sp, home + LOCK_OUT[0], home + LOCK_OUT[1])));
  const k = swayed(sp) * (1 - lock);
  const { hand, turn: spin } = FLAK_SWAY;
  // The wrist's turn: the tilt off the chambers' line (the shells with it), then the float.
  const [pitch, roll] = tilted(sp);
  const w = view([0, 1, 2].map(i => spin[i] * k * drift(sp, i)) as Vec3);
  const twist = (v: Vec3) =>
    rotate(rotate(rotate(v, along([0, 0, 0], ax[2], roll)), along([0, 0, 0], ax[0], pitch)), w);
  const head = add(foot, view([0, 1, 2].map(i => hand[i] * k * drift(sp, i + 3)) as Vec3));
  const sax = [twist(ax[0]), twist(ax[1]), twist(ax[2])];
  // The wrist bends about the tab as it drives the shells home, and back.
  const bend = flex * Math.sin(Math.PI * span(sp, BROUGHT, home));
  const wrist = (v: Vec3) => rotate(v, along([0, 0, 0], sax[1], bend));
  // Round them until they are `push[1]` out of the chambers, flat on their heads by `push[0]`: the
  // fingers cannot follow them into the steel.
  const on = 1 - ease(span(shellsOut(Math.max(sp, BROUGHT)), push[0], push[1]));
  const n = wrist(unit(inFrame(n0, sax)));
  const f = unit(across(wrist(inFrame(f0, sax)), n));
  // The shells home, it comes up off the heads, not into the breech's face.
  const off = ease(span(sp, home - LIFT_OFF[0], home - LIFT_OFF[1]));
  const at = add(
    head,
    wrist(inFrame(add(a0, [off * lift[0], off * lift[1], off * lift[2] - deep * (1 - on)]), sax)),
  );
  const c = curl + (open - curl) * on;
  return { shells: [head, sax], at, f, n, curl: c };
};
