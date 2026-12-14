// The pouch the spare batteries come from (the user, 2026-11-09: a small pouch on the hip, under the
// jacket; nothing on the chest): on the left hip at the belt, the top of a spare battery glowing at
// its mouth. Drawn with the pelvis, on the own body and the others'.
import { glow as lit } from '../flag/flag';
import { AT_POUCH, BROUGHT, TAKEN, ease, span } from '../gun/reload';
import { add, cross, dot, dress, mix, place, smooth, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Steps } from '../gun/data/reload';
import { FED, PULLED } from './data/pouch';
import { JOINT as J, rest, solve, turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';

/** The pouch: a soft box, and the spare's glowing top. Unit sized, scaled where it is placed. */
const BAG = dress(
  smooth(
    [
      [0, 0],
      [1, 0.05],
      [1, 0.9],
      [0.8, 1],
      [0, 1],
    ],
    8,
  ),
  [0.06, 0.065, 0.07],
);
const CAP = dress(
  smooth(
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    6,
  ),
  [0.25, 0.9, 1],
);
lit(CAP, 0, 1);

/** `o` moved `k` along `d`; the cross product. */
const along = (o: Vec3, d: Vec3, k: number): Vec3 => add(o, d.map(v => v * k) as Vec3);

/** The middle of the pouch's mouth in the rest pose, just under the jacket's hem on the left hip, from the pelvis. */
const MOUTH = sub([-0.2, 0.975, 0.01], solve(rest()).pos[J.PELVIS]);

/**
 * The pouch's mouth for a skeleton with its pelvis at `at` turned by `q`, and its axes: out of the
 * hip, forward, and down into it.
 */
export const pouchAt = (at: Vec3, q: Quat): [Vec3, Vec3[]] => [
  add(at, turn(q, MOUTH)),
  [turn(q, [-1, 0, 0]), turn(q, [0, 0, -1]), turn(q, [0, -1, 0])],
];

/** Appends the pouch, and the spare's top 8 mm out of it, for the pelvis at `at` turned by `q`. */
export const pouch = (out: Out, at: Vec3, q: Quat) => {
  const [m, ax] = pouchAt(at, q);
  place(out, BAG, m, ax, [0, 0, 0], [0.019, 0.026, 0.08]);
  place(out, CAP, add(m, ax[2].map(v => -0.008 * v) as Vec3), ax, [0, 0, 0], [0.012, 0.012, 0.012]);
};

/**
 * The left hand fetching a new battery from the pouch at `s` of a swap (the user, 2026-11-09): from
 * `start` down over the pouch, into it, then up with the battery along an arc to `seat`, where the
 * gun takes it at BROUGHT. Where the hand holds it (the battery's middle) and the way it points,
 * the battery's foot and axes once it is out, how closed the hand is, and where the pouch is. `steps`: when the hand sets
 * off, is at the pouch, out of it and at the seat.
 */
export const fetched = (
  s: number,
  [mouth, [, , down]]: [Vec3, Vec3[]],
  [seat, ax]: [Vec3, Vec3[]],
  start: Vec3,
  [off, atPouch, taken, brought] = [0.14, AT_POUCH, TAKEN, BROUGHT],
): { at: Vec3; g: Vec3; inside: Vec3; carry?: [Vec3, Vec3[]]; curl: number } => {
  const up = down.map(v => -v) as Vec3;
  const k = ease(span(s, taken, brought));
  const dip = span(s, atPouch, atPouch + 0.03) - span(s, taken - 0.03, taken);
  const inside = along(mouth, up, 0.046 - 0.05 * dip);
  const arc = along(mix(inside, along(seat, ax[2], 0.046), k), up, 0.1 * Math.sin(Math.PI * k));
  const g = unit(mix(up, ax[2], k));
  const r = unit(along(ax[0], g, -dot(ax[0], g)));
  return s < taken
    ? {
        at: mix(start, inside, ease(span(s, off, atPouch))),
        g,
        inside,
        curl: s < atPouch + 0.02 ? 0.35 : 0.9,
      }
    : { at: arc, g, inside, carry: [along(arc, g, -0.046), [r, cross(g, r), g]], curl: 0.9 };
};

/**
 * The left hand feeding a new battery from the pouch to a grip it goes up into in line (the user,
 * 2026-12-12: the pistol's reference): as fetched(), but it comes out of the pouch on a curve that
 * ends along the grip's line, still moving as it reaches the mouth at `brought`, and holds the
 * battery by its lower end (FED). `seat` is the battery's frame in the gun: at the mouth until
 * `brought`, where the gun has it after. From then on the fist stays on it, until it opens to slap it (palming()).
 */
export const feeding = (
  s: number,
  [mouth, [, ahead, down]]: [Vec3, Vec3[]],
  [seat, ax]: [Vec3, Vec3[]],
  start: Vec3,
  { off, atPouch, taken, brought, pulled }: Steps,
): { at: Vec3; g: Vec3; carry?: [Vec3, Vec3[]]; curl: number } => {
  const up = down.map(v => -v) as Vec3;
  // The thumb ahead at the hip, across the hanging forearm, as a wrist can have it.
  const fist = unit(mix(ahead, up, FED.tip));
  if (s < taken) {
    const inside = along(mouth, up, FED.top - 0.05 * span(s, atPouch, atPouch + 0.03));
    return {
      at: mix(start, inside, ease(span(s, off, atPouch))),
      g: fist,
      curl: s < atPouch + 0.02 ? 0.35 : 0.9,
    };
  }
  const u = span(s, taken, brought);
  // From rest, slowing to the pace it keeps into the push.
  const k = u * u * (3 - FED.pace - (2 - FED.pace) * u);
  const [a, b, c] = [
    along(mouth, up, -FED.deep),
    along(mouth, up, FED.rise),
    along(seat, ax[2], -FED.line),
  ];
  const n = 1 - k;
  const foot = [0, 1, 2].map(
    i => n * n * n * a[i] + 3 * n * n * k * b[i] + 3 * n * k * k * c[i] + k * k * k * seat[i],
  ) as Vec3;
  const g = unit(mix(fist, ax[2], ease(k / FED.lined)));
  const r = unit(along(ax[0], g, -dot(ax[0], g)));
  const held = pulled ? PULLED.hold : FED.hold;
  const hold = FED.top + (held - FED.top) * ease(k / FED.lined);
  return {
    at: along(foot, g, hold),
    g,
    carry: [foot, [r, cross(g, r), g]],
    curl: 0.9,
  };
};

/**
 * The left hand taking the old cell out of a rifle (the user, 2026-12-12: its reference): round its
 * foot, with it out of the well, then off along its line and down past the hip, where it throws it.
 * `seat` is the cell's frame in the rifle at `s`.
 */
export const pulling = (
  s: number,
  [mouth, [left, ahead, down]]: [Vec3, Vec3[]],
  [seat, ax]: [Vec3, Vec3[]],
  { slide, pulled = 0, release }: Steps,
): { at: Vec3; g: Vec3; carry?: [Vec3, Vec3[]]; curl: number } => {
  const up = down.map(v => -v) as Vec3;
  const k = span(s, pulled, release);
  const { hold, on, at } = PULLED;
  const c = along(seat, ax[2], -on);
  const end = along(along(along(mouth, left, at[0]), up, at[1]), ahead, at[2]);
  const n = 1 - k;
  const foot = [0, 1, 2].map(i => n * n * seat[i] + 2 * n * k * c[i] + k * k * end[i]) as Vec3;
  const g = unit(mix(ax[2], unit(mix(ahead, up, FED.tip)), ease(k)));
  const r = unit(along(ax[0], g, -dot(ax[0], g)));
  return {
    at: along(foot, g, hold),
    g,
    carry: s < pulled ? undefined : [foot, [r, cross(g, r), g]],
    curl: 0.35 + 0.55 * ease(span(s, slide - 0.04, slide)),
  };
};

/**
 * The left hand through a reload by `steps`: the old cell pulled out and thrown down where it is
 * (pulling()), then the new one fed (feeding()). `seat`: the battery's frame in the weapon at
 * seatAt() of `s`; `start` where the hand sets off from when it pulls nothing.
 */
export const handling = (
  s: number,
  hip: [Vec3, Vec3[]],
  seat: [Vec3, Vec3[]],
  start: Vec3,
  steps: Steps,
) =>
  !steps.pulled
    ? feeding(s, hip, seat, start, steps)
    : s < steps.release
      ? pulling(s, hip, seat, steps)
      : feeding(
          s,
          hip,
          seat,
          s < steps.taken ? pulling(steps.release, hip, seat, steps).at : start,
          steps,
        );

/** The moment of the reload the battery's frame is wanted at for handling(): the old one's, then at the mouth until the new one is. */
export const seatAt = (s: number, { pulled, release, brought }: Steps) =>
  pulled && s < release ? s : Math.max(s, brought);
