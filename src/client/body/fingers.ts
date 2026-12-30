import { FIT, FIT_PRESS } from './data/fitted';
import { CUTS } from '../../shared/constants/blade';
import { TAU } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { clamp } from '../../shared/maths/clamp';
import { ease, span } from '../shape/ease';
import { add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, rest, solve } from '../rig';

import { X } from './constants';
import { along } from './reach';
import {
  BEND_1,
  BEND_1_CURL,
  BEND_2,
  BEND_2_CURL,
  BEND_3,
  BEND_3_CURL,
  BONES,
  BONY_SHAFT,
  CREASE,
  CUP_TO,
  FAN,
  FAN_OPEN,
  FINGER_R,
  FIST_JOINTS,
  FIST_SPAN,
  FLESH,
  GRIP_CURL,
  HOOK,
  JOINT_HEAD,
  JOINT_WIDE,
  KNEE,
  KNUCKLE,
  KNUCKLE_RINGS,
  LITTLE_IN,
  OVAL,
  OVAL_BONY,
  ROOT_FLARE,
  ROOT_SINK,
  SNAP,
  TIP_IN,
  TIP_POINT,
  UNTUCK,
  CREASE_FLESH,
  SWELL,
  SWELL_BONY,
  LAST_KNEE,
  PAST_EDGE,
  ROOT_THIN,
  ROOT_RING,
  ROOT_K,
  ROOT_TAPER,
  BEND1_A,
  BEND1_A_TAPER,
  BEND1_B,
  BEND1_B_TAPER,
  BEND1_FLAT,
  EDGE_K,
  EDGE_TAPER,
  BARE_K,
  BARE_TAPER,
  BARE_GAP,
  BEND2_A,
  BEND2_A_TAPER,
  BEND2_B,
  BEND2_B_TAPER,
  BEND2_HEAD,
  LAST_K,
  LAST_TAPER,
  BONY_LAST,
  PAD_EDGE,
  BONY_TIP_IN,
  BONY_TIP,
  BONY_TIP_THIN,
  TIP_PAD,
  TIP_END,
} from './data/fingers';

// The names importers take from here.
export {
  TOWARD,
  THICK,
  THICK_X,
  LENGTH_X,
  LENGTH,
  THUMB_WIDE,
  THUMB,
  HAND_F,
  CLAW_HAND,
  FINGER_SIDES,
  LANK,
  RAKE,
  CLAW_L,
  HUNTER_HAND,
  CLAW_ROLL,
  GUARD,
  COMPUTER,
  POKE,
  CANNON_STEADY,
  COMPUTER_POLE,
  GUARD_CURL,
  LUNGE_L,
  TUCK,
  HUNTER_CLAW,
  FINGER_R,
  BONES,
  BARE,
  LITE,
  KNEE,
  KNEE_SHARP,
  CREASE,
  FLESH,
  JOINT_HEAD,
  JOINT_WIDE,
  KNUCKLE,
  MOUND_RINGS,
  FIST_JOINTS,
  KNEE_FIST,
  SHELL,
  STRAP,
  WRIST_LIGHTS,
} from './data/fingers';

/** The thumb's two segments when the palm carries the rifle's handguard (CUP_TO), unit. */
export const CUP: Vec3[] = CUP_TO.map(v => unit(v));

/** The wrist joint at rest: the cuff's ring is placed from it. */
export const WRIST = solve(rest()).pos[J.HAND_R];

/** A ring of a tube: its centre and its two half axes. */
export type Ring = [c: Vec3, x: Vec3, y: Vec3];

/** The sines and cosines of `sides` steps round a ring, (i * TAU) / sides each: worked out once a count of sides. */
const ROUND = new Map<number, [Float64Array, Float64Array]>();
const roundOf = (sides: number) => {
  let r = ROUND.get(sides);
  if (!r) {
    r = [new Float64Array(sides), new Float64Array(sides)];
    for (let i = 0; i < sides; i++) {
      r[0][i] = Math.sin((i * TAU) / sides);
      r[1][i] = Math.cos((i * TAU) / sides);
    }
    ROUND.set(sides, r);
  }
  return r;
};

/**
 * Appends, through `put(position, normal)`, the tube through `rings`: `sides` around, the normals
 * smooth along it and around it (from the rings either side), a ring of no extent a point that
 * closes the tube. The first ring's normals are its radial ones with `lean` along the tube, to meet
 * the surface it grows out of.
 */
export const tube = (
  rings: Ring[],
  sides: number,
  put: (p: Vec3, n: Vec3, r: number) => void,
  lean?: number,
  /** How square the back of ring `r` is across: the power of its cosines, 1 (none given) a round one. */
  square?: (r: number) => number,
) => {
  const [sin, cos] = roundOf(sides);
  const P = rings.map(([c, x, y], r) => {
    if (!x.some(Boolean)) {
      return [c];
    }
    const row: Vec3[] = [];
    for (let i = 0; i < sides; i++) {
      let s = sin[i];
      let k = cos[i];
      if (square) {
        // The palm's side stays round: the flesh a grip presses.
        const e = s < 0 ? 1 : square(r);
        s = Math.sign(s) * Math.abs(s) ** e;
        k = Math.sign(k) * Math.abs(k) ** e;
      }
      row.push([
        c[0] + x[0] * k + y[0] * s,
        c[1] + x[1] * k + y[1] * s,
        c[2] + x[2] * k + y[2] * s,
      ]);
    }
    return row;
  });
  /** Vertex i of ring r in a grid, the rings clamped and a point the same for every i. */
  const at = (G: Vec3[][], r: number, i: number) => {
    const row = G[Math.min(Math.max(r, 0), G.length - 1)];
    return row[(i + row.length) % row.length];
  };
  // unit(cross(sub(...), sub(...))) written out, the same operations in the same order: its three
  // arrays a normal were a tenth of a hand's build (2026-12-19).
  const N = P.map((row, r) =>
    row.map((_, i): Vec3 => {
      if (lean != null && !r) {
        return unit([cos[i], sin[i], lean]);
      }
      // A point has no ring to go round: its normal is the way the tube runs into it.
      if (row.length < 2) {
        return unit(sub(row[0], rings[r - 1][0]));
      }
      const a = at(P, r, i + 1);
      const b = at(P, r, i - 1);
      const c = at(P, r + 1, i);
      const d = at(P, r - 1, i);
      const ux = a[0] - b[0];
      const uy = a[1] - b[1];
      const uz = a[2] - b[2];
      const vx = c[0] - d[0];
      const vy = c[1] - d[1];
      const vz = c[2] - d[2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      return [nx / l, ny / l, nz / l];
    }),
  );
  // Each quad between ring r - 1 and ring r, (r - 1, i), (r - 1, i + 1), (r, i + 1), (r, i): two
  // triangles, or one into a point. Written out: a corner's indices in fresh arrays were most of the
  // hand's build (2026-12-18).
  for (let r = 1; r < P.length; r++) {
    const two = P[r].length > 1;
    for (let i = 0; i < sides; i++) {
      put(at(P, r - 1, i), at(N, r - 1, i), r - 1);
      put(at(P, r - 1, i + 1), at(N, r - 1, i + 1), r - 1);
      put(at(P, r, i + 1), at(N, r, i + 1), r);
      if (two) {
        put(at(P, r - 1, i), at(N, r - 1, i), r - 1);
        put(at(P, r, i + 1), at(N, r, i + 1), r);
        put(at(P, r, i), at(N, r, i), r);
      }
    }
  }
};

/**
 * How far the Hunter's left hand is out ahead (LUNGE_L) and in at the belly (TUCK), 0 to 1 each, at
 * `prog` of his cut (-1: none): out through the wind-up to the strike, then in within a tenth of
 * the cut, held, and back to the guard over its last quarter.
 */
export const counter = (p: Pick<PlayerState, 'cut'>, prog: number): [number, number] => {
  if (prog < 0) {
    return [0, 0];
  }
  const c = CUTS[p.cut ?? 0] ?? CUTS[0];
  const st = c.strike / c.ticks;
  const snap = ease(span(prog, st, st + SNAP));
  const back = 1 - ease(span(prog, UNTUCK, 1));
  return [ease(span(prog, 0, st)) * (1 - snap), snap * back];
};
/**
 * The xeno's claws (true), the Hunter's nails ('short'), a zombie's talons out of a man's
 * fingers ('talon'), or out of the Hunter's hide as his zombie's ('hide-talon').
 */
export type Claws = boolean | 'short' | 'talon' | 'hide-talon';
/**
 * The rings of a finger, in the hand's space: from `p` along `d1`, `d2` then `d3`, its three
 * phalanges (BONES of `l`), `r` thick at the root, the first ring across `t`. Each bend is a curve
 * through the joint, not a corner, so that a fist keeps a round knuckle. The glove ends at ring
 * BARE in a rolled edge; the skin goes on to the tip.
 */
export const finger = (
  p: Vec3,
  d1: Vec3,
  d2: Vec3,
  d3: Vec3,
  l: number,
  r: number,
  t: Vec3,
  /** 0 to 1: a skeleton's finger (the xeno's), thin bones between swollen knuckles, a fine tip. */
  bony = 0,
  /** How far each joint's curve reaches along the bones, a share of them: less, a sharper joint. */
  knee = KNEE,
  /** 0 to 1: a fist's finger, the flesh inside each joint pressed flat (CREASE) where a sharp bend would fold the skin through itself. */
  crease = 0,
  /** 0 to 1, how far a fitted glove's finger is bent (the marine's in his own eyes, data/fitted.ts): bones of an even thickness, pressed at the joints on the palm's side alone. None: as ever. */
  fit?: number,
): Ring[] => {
  const [l1, l2, l3] = BONES.map(k => k * l);
  const shaft = 1 - BONY_SHAFT * bony;
  const oval = OVAL + OVAL_BONY * bony;
  const taper = 1 - bony;
  const j1 = along(p, d1, l1);
  const j2 = along(j1, d2, l2);
  /** A ring at `c` across `d`, `k` thick, `h` of that from the palm side to the back. */
  const ring = (c: Vec3, d: Vec3, k: number, h = 1, rise = 0, pad = 0, w = 1): Ring => {
    const [t, y] = [unit(d), unit(cross(d, X))];
    // A man's finger is a little wider than it is deep (the user, 2026-11-17: more real hands).
    // `rise` lifts its back alone, the palm side where it was: the head of a knuckle. `pad` swells
    // its palm side alone: the flesh under a phalanx. `w` widens it alone.
    return [
      add(c, y.map(v => (v * (rise - pad)) / 2) as Vec3),
      cross(y, t).map(v => v * r * k * w) as Vec3,
      y.map(v => v * (r * k * h * oval + (rise + pad) / 2)) as Vec3,
    ];
  };
  // A man's finger (the user, 2026-11-26: a more real hand): flesh under each phalanx, and at each
  // joint a head on the back, a crease under it and more width. The xeno's bones have none.
  const fits = fit !== undefined;
  const press = Math.max(CREASE * crease, fits ? FIT_PRESS[0] + FIT_PRESS[1] * fit : 0);
  const [PAD, KNOB, WIDE] = [
    fits ? 0 : FLESH * (1 - CREASE_FLESH * crease),
    JOINT_HEAD,
    fits ? 0 : JOINT_WIDE,
  ].map(v => v * taper * (r / FINGER_R));
  /**
   * The bend from `a` to `b` round the joint `j`, a curve on it (its ends along the two bones, no
   * kink where it meets them): four rings, `k0` to `k1` thick.
   */
  const bend = (
    a: Vec3,
    j: Vec3,
    b: Vec3,
    k0: number,
    k1: number,
    flat = 0,
    head = 1,
    pressed = press,
  ) => {
    const c = j;
    return [1 / 5, 2 / 5, 3 / 5, 4 / 5].map(k =>
      ring(
        mix(mix(a, c, k), mix(c, b, k), k),
        add(mix(sub(c, a), [0, 0, 0], k), mix(sub(b, c), [0, 0, 0], 1 - k)),
        // A knuckle swells a little over its joint; a skeleton's, a lot.
        (k0 + (k1 - k0) * k) *
          (shaft + (fits ? 0 : SWELL + SWELL_BONY * bony) * Math.sin(Math.PI * k)),
        // Flatter across the joint, most at its middle: the inside of the bend does not fold.
        1 - flat * Math.sin(Math.PI * k),
        KNOB * head * Math.sin(Math.PI * k),
        -pressed * r * Math.sin(Math.PI * k),
        1 + (WIDE / r) * head * Math.sin(Math.PI * k),
      ),
    );
  };
  // The first bend from 60 % back along the first bone to 60 % along the second: a wide knuckle,
  // its inside not folded.
  const [a1, mid, b2] = [
    along(j1, d1, -knee * l1),
    along(j1, d2, knee * l2),
    along(j2, d3, Math.min(knee, LAST_KNEE) * l3),
  ];
  // The second bend starts past the glove's edge, or closer to its joint on a sharp one.
  const s2 = along(j1, d2, Math.max(knee * l2 + PAST_EDGE, (1 - knee) * l2));
  // The root sunk 12 mm in the palm and flared, a fillet that leaves it at a slant with no seam
  // (the user, 2026-11-09).
  // The knuckle (the user, 2026-11-26: a more real hand): the first bone turns out of the palm
  // round its joint over two rings between the root and the bone, and the head of the joint stands
  // out of the back of the hand, further the more the finger is bent (KNUCKLE).
  const rise = KNUCKLE[0] + KNUCKLE[1] * (1 - dot(unit(d1), unit(t)));
  return [
    // The xeno's thin finger leaves the palm thinner too: no step down just past its root.
    ring(along(p, unit(t), -ROOT_SINK), t, ROOT_FLARE * (1 - ROOT_THIN * bony)),
    ring(p, t, ROOT_RING * (1 - ROOT_THIN * bony), 1, rise),
    ...KNUCKLE_RINGS.map(([f, turn, k, up]) =>
      ring(
        along(p, d1, f * (1 - knee) * l1),
        add(unit(t), unit(d1).map(v => v * turn) as Vec3),
        k * (1 - ROOT_THIN * bony),
        1,
        rise * up,
      ),
    ),
    // It tapers from its root to its tip (the user, 2026-11-17: they were tubes), a human one.
    ring(a1, d1, fits ? FIT.root : shaft * (ROOT_K - ROOT_TAPER * taper), 1, 0, PAD),
    ...bend(
      a1,
      j1,
      mid,
      fits ? FIT.bend1[0] : BEND1_A - BEND1_A_TAPER * taper,
      fits ? FIT.bend1[1] : BEND1_B - BEND1_B_TAPER * taper,
      fits ? 0 : BEND1_FLAT,
    ),
    // The glove's edge, rolled, then the bare finger a hair beyond it.
    ring(mid, d2, fits ? FIT.edge : (EDGE_K - EDGE_TAPER * taper) * shaft, 1, 0, PAD * PAD_EDGE),
    ring(
      along(mid, d2, BARE_GAP),
      d2,
      fits ? FIT.bare : (BARE_K - BARE_TAPER * taper) * shaft,
      1,
      0,
      PAD * PAD_EDGE,
    ),
    ...bend(
      s2,
      j2,
      b2,
      fits ? FIT.bend2[0] : BEND2_A - BEND2_A_TAPER * taper,
      fits ? FIT.bend2[1] : BEND2_B - BEND2_B_TAPER * taper,
      0,
      BEND2_HEAD,
      // A fitted one's as far as it is bent: a thumb's, straight, keeps its line.
      fits ? Math.max(CREASE * crease, FIT_PRESS[1] * 2 * (1 - dot(d2, d3))) : press,
    ),
    // The xeno's last phalanx as wide as its claw's root, which goes on from it.
    ring(
      b2,
      d3,
      fits ? FIT.last : (LAST_K - LAST_TAPER * taper) * (1 - BONY_LAST * bony),
      1,
      0,
      PAD,
    ),
    // Its tip thinner inside the claw, which sheathes it: none of it through the claw.
    // A round tip: the pad of the finger, not a cone.
    ...(bony
      ? [ring(along(j2, d3, l3 - BONY_TIP_IN), d3, BONY_TIP * (1 - BONY_TIP_THIN * bony))]
      : [
          ring(along(j2, d3, l3 - TIP_IN), d3, fits ? FIT.pad : TIP_PAD, 1, 0, PAD * PAD_EDGE),
          ring(along(j2, d3, l3 + TIP_IN), d3, fits ? FIT.tip : TIP_END),
        ]),
    ring(along(j2, d3, l3 + TIP_POINT), d3, 0),
  ];
};

/** How far past a grip's curl toward a fist `curl` is, 0 to 1. */
export const clench = (curl: number) => clamp((curl - GRIP_CURL) / FIST_SPAN);
/**
 * The directions of the three phalanges of the finger i (index to little) at `curl`, in the hand's
 * space. At 0.9, the curl of every grip, they go round a handle 2.5 cm thick 7.8 cm along the
 * fingers from the wrist and 2.2 cm toward the palm, their tips back at the heel of the palm (the
 * user, 2026-11-09: the fingers stood off the katana's grip).
 */
export const phalanges = (curl: number, i: number, spread = 1, hook = 0): [Vec3, Vec3, Vec3] => {
  // `spread` times the open hand's fan: wider apart, as on the Hunter's disc. What it adds turns
  // the first bone only partly, the rest further out (FAN), so the finger leaves the knuckle
  // without a kink.
  const base = -(i - 1.5) * FAN_OPEN * (1 - curl);
  // A spread hand's little finger turns in toward the ring finger (LITTLE_IN, the user 2026-11-23).
  const little = spread > 1 && i === 3 ? LITTLE_IN : 1;
  const splays = FAN.map(f => base * little * (1 + (spread - 1) * f));
  // Past a grip's curl the joints bend no more (tighter, a bend folds into itself): the finger
  // turns at its root.
  const k = Math.min(curl, GRIP_CURL);
  // Past it, a fist (the user, 2026-11-26): the first bone comes back square to the back of the
  // hand while the two joints beyond close further (FIST_JOINTS), the tips into the palm. Until then
  // the finger turned on at its root alone, and a fist was a grip with no handle in it.
  const fist = clench(curl);
  const a = BEND_1 + BEND_1_CURL * k + (FIST_JOINTS[0] - (BEND_1 + BEND_1_CURL * GRIP_CURL)) * fist;
  const b =
    a + BEND_2 + BEND_2_CURL * k + (FIST_JOINTS[1] - (BEND_2 + BEND_2_CURL * GRIP_CURL)) * fist;
  // `hook` (radians) bends the finger further as a hand gripping an edge does, over its three
  // joints: the first bone lifted a little at the knuckle, most of the bend at the middle joint,
  // the rest at the last (HOOK, each joint's share).
  const [x, y, z] = [
    a + HOOK[0] * hook,
    b + (HOOK[0] + HOOK[1]) * hook,
    b +
      BEND_3 +
      BEND_3_CURL * k +
      (FIST_JOINTS[2] - (BEND_3 + BEND_3_CURL * GRIP_CURL)) * fist +
      hook,
  ].map((n, j) => unit([splays[j], -Math.sin(n), Math.cos(n)]));
  return [x, y, z];
};
