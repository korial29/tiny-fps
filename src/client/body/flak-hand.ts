// The own left hand round the flak shotgun's two new shells in first person (the user,
// 2026-12-02: "the hand is completely frozen and stiff when it inserts the shells"): it holds
// them from the pouch to the breech, lines them up with the chambers with the wrist, rolls onto
// their heads to push them home and lets go; and a slight float of the hand and the open gun
// through the reload. No DOM.
import { BROUGHT, TAKEN, ease, span } from '../gun/reload';
import { FLAK_STEPS, shellsOut } from '../gun/flak';
import { CLIP_TAB } from '../gun/flak/clip';
import { grown } from '../gun/flak/shape';
import { add, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { across, along } from './reach';
import { rotate } from './wield';

/**
 * How the left hand carries the two shells in their clip and pushes them home (the user,
 * 2026-12-02: no pinch, the hand nearly flat on the clip and the heads), in the shells' own frame
 * [right, up, forward into the chambers]: the palm on the heads (`n`, toward the chambers), the
 * fingers to the right across them (`f`), almost closed round the block (`curl`, the user,
 * 2026-12-02: gripping it), all the way to the seat; its grip point `at` from the
 * clip's tab (metres; wield()'s, near the knuckles), the palm's skin on the heads. The fingers open
 * quickly (`open`) as the shells seat (FLAK_STEPS.home), the clip left on their rims.
 *
 * From the pouch the fist is closed round the shells and the clip instead (`wrap`: the palm on the
 * pair's left flank, the fingers up over them, the user, 2026-12-02: "tant pis si ça rentre
 * dedans"), and rolls onto their heads (the pose above) as they come `push[1]` to `push[0]` metres
 * out of the chambers.
 *
 * The shells come to the breech from `come` behind it, left of it and below it (metres at most),
 * the arm up from the pouch below the view. On their way in they come `tilt` radians off the
 * chambers' line (noses up about their right, rolled about their axis), the wrist turning them in
 * line just before BROUGHT along (1 - u)² (1 - `over` u), which swings some 9 % past the line and
 * back; and pushing them home the wrist bends `flex` radians about their up, about the tab. Off
 * them, the hand goes `away` to the left, down and back (the drop last, past the action's side).
 */
export const FLAK_PINCH = {
  wrap: { n: [1, 0, 0] as Vec3, f: [0.35, 1, 0.3] as Vec3, at: [0.008, 0.035, 0.01] as Vec3 },
  push: [0.04, 0.085] as [number, number],
  n: [0.46, -0.76, 0.46] as Vec3,
  f: [0.87, 0.28, -0.41] as Vec3,
  at: [0.045, 0.045, -0.05] as Vec3,
  curl: 0.8,
  open: 0.2,
  come: [0.03, 0.06, 0.12] as Vec3,
  away: [0.28, 0.1, 0.06] as Vec3,
  tilt: [0.22, -0.28] as [number, number],
  over: 2.6,
  flex: 0.1,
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
 * about their axis]: full on the way, then lined up by the wrist in the last 0.12 of the way,
 * overshooting a little and settling at nothing at BROUGHT, its rate nothing there.
 */
const tilted = (sp: number): [number, number] => {
  if (sp < TAKEN || sp >= BROUGHT) {
    return [0, 0];
  }
  const u = span(sp, BROUGHT - 0.12, BROUGHT);
  const k = ease(span(sp, TAKEN, TAKEN + 0.06)) * (1 - u) ** 2 * (1 - FLAK_PINCH.over * u);
  return [FLAK_PINCH.tilt[0] * k, FLAK_PINCH.tilt[1] * k];
};

/** The clip's tab, as big as the shells are drawn. */
const TAB = grown(CLIP_TAB);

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
  const { n: n1, f: f1, at: a1, wrap, push, curl, open, flex } = FLAK_PINCH;
  const { home } = FLAK_STEPS;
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
  // The fist round the shells' rear until they are `push[1]` out of the chambers, then on their
  // heads by `push[0]`, to drive them home: it cannot follow them into the steel.
  const on = 1 - ease(span(shellsOut(Math.max(sp, BROUGHT)), push[0], push[1]));
  const n = wrist(unit(inFrame(mix(wrap.n, n1, on), sax)));
  const f = unit(across(wrist(inFrame(mix(wrap.f, f1, on), sax)), n));
  const at = add(add(head, inFrame(TAB, sax)), wrist(inFrame(mix(wrap.at, a1, on), sax)));
  // The fingers open a little as the shells seat: the clip stays on their rims.
  const c = curl + (open - curl) * ease(span(sp, home - 0.01, home + 0.04));
  return { shells: [head, sax], at, f, n, curl: c };
};
