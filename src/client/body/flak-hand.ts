// The own left hand round the flak shotgun's two new shells in first person (the user,
// 2026-12-02: "the hand is completely frozen and stiff when it inserts the shells"): it holds
// them from the pouch to the breech, lines them up with the chambers with the wrist, rolls onto
// their heads to push them home and lets go; and a slight float of the hand and the open gun
// through the reload. No DOM.
import { ease, span } from '../gun/reload';
import { FLAK_STEPS, shellsOut } from '../gun/flak';
import { add, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { keyed } from './keyed';
import { across, along } from './reach';
import { rotate } from './wield';

/**
 * How the left hand carries the two shells in their clip and pushes them home (the user,
 * 2026-12-04, after the reference video), in the shells' own frame [right, up, forward into the
 * chambers]: the hand comes over them from the left, the palm on their heads (`n`, toward the
 * chambers), the fingers to the right across them (`f`) and down round the right one (`curl`), the
 * noses out under the hand; its grip point `at` from the middle of the heads (metres; wield()'s,
 * near the knuckles), the heads `deep` in the hand until then. The fingers open flat (`open`) as they come `push[1]` to `push[0]` metres out
 * of the chambers, the palm driving them home.
 *
 * On their way in they come `tilt` radians off the
 * chambers' line (noses up about their right, rolled about their axis), the wrist turning them in
 * line just before BROUGHT along (1 - u)² (1 - `over` u), which swings some 9 % past the line and
 * back; and pushing them home the wrist bends `flex` radians about their up, about the tab. Off
 * them, the hand goes `away` to the left, down and back (the drop last, past the action's side).
 * The elbow goes toward `pole` in the view, out and ahead: the forearm crosses close to the eye.
 */
export const FLAK_PINCH = {
  push: [0.045, 0.075] as [number, number],
  n: [0.1, 0, 1] as Vec3,
  f: [1, 0, 0] as Vec3,
  at: [0.025, 0.012, -0.004] as Vec3,
  deep: 0.009,
  lift: [0, 0, -0.032] as Vec3,
  curl: 0.52,
  open: 0.2,
  away: [0.17, 0.05, 0.12] as Vec3,
  tilt: [-0.92, -0.1] as [number, number],
  over: 2.6,
  flex: 0.1,
  pole: [-0.8, 0, 0.6] as Vec3,
};

/**
 * The float of a human hand through the flak shotgun's reload (the user, 2026-12-02): how far the
 * left hand drifts in the view (x right, y up, z ahead), metres, and how far it turns about those
 * axes, radians; how far the open gun drifts and rolls, lighter, as a breath. Locked to the shells
 * while they go home, faded in and out at the reload's ends so that its start and end are as before.
 */
export const FLAK_SWAY = {
  hand: [0.005, 0.004, 0.004] as Vec3,
  turn: [0.035, 0.025, 0.045] as Vec3,
  gun: [0.003, 0.0025, 0.002] as Vec3,
  roll: 0.025,
};

/**
 * A smooth drift in [-1, 1] at `sp` of a reload, its channel `i` its own: three sines of the share
 * at incommensurate rates (1.7, 2.9 and 4.6 turns a reload), never Date or random, so that the
 * same moment of a reload always looks the same.
 */
export const drift = (sp: number, i: number): number => {
  const t = 2 * Math.PI * sp;
  return (
    0.5 * Math.sin(1.7 * t + 1.3 * i) +
    0.3 * Math.sin(2.9 * t + 2.1 * i + 0.7) +
    0.2 * Math.sin(4.6 * t + 0.9 * i + 2.3)
  );
};

/** How much of the float is on at `sp` of a reload (-1 none): none at its very start and end. */
export const swayed = (sp: number): number =>
  sp < 0 ? 0 : ease(span(sp, 0.02, 0.16)) * (1 - ease(span(sp, 0.84, 0.98)));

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
  const u = span(sp, BROUGHT - 0.08, BROUGHT);
  const k = ease(span(sp, TAKEN, TAKEN + 0.06)) * (1 - u) ** 2 * (1 - FLAK_PINCH.over * u);
  return [FLAK_PINCH.tilt[0] * k, FLAK_PINCH.tilt[1] * k];
};

/** Where the left hand hangs through a reload when it is at nothing, in the view: under its lower left. */
export const FLAK_HIP: Vec3 = [-0.24, -0.5, 0.16];
/** Its way between the fore-end at `fore` and there, `k` of it gone: straight down off the wood, then away. */
export const flakHung = (fore: Vec3, k: number): Vec3 =>
  [k ** 2.5, k, k ** 2.5].map((w, i) => fore[i] + (FLAK_HIP[i] - fore[i]) * w) as Vec3;
/**
 * The way the new shells come to the breech, from the pouch: the share of the reload, then metres to
 * the right, up and ahead of the chambers in the view. In from the left and over the open breech, as
 * in the reference video (the user, 2026-12-04), then down to it.
 */
const COME = [
  [0.425, -0.27, -0.04, -0.04],
  [0.465, -0.17, -0.01, -0.04],
  [0.51, -0.06, 0.01, -0.03],
];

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
    ease(span(sp, BROUGHT - 0.1, BROUGHT)) * (1 - ease(span(sp, home + 0.08, home + 0.18)));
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
  const off = ease(span(sp, home - 0.055, home - 0.02));
  const at = add(
    head,
    wrist(inFrame(add(a0, [off * lift[0], off * lift[1], off * lift[2] - deep * (1 - on)]), sax)),
  );
  const c = curl + (open - curl) * on;
  return { shells: [head, sax], at, f, n, curl: c };
};
