// The dead man at the console (the user, 2026-11-30): the marine's own body without its armour,
// as the wreck's captain (hulk/pilot.ts), sat as a rover's rider in the swivel chair out from the
// desk (bunker/props.ts draws the chair), his feet on the floor, his head fallen forward, one arm
// hanging. Long dead: the skin a pale white. Thin, sparse grey-white hair of mid length parted in the middle, down to his
// shoulders, clean shaven (no beard: the user), a
// white jumpsuit: the DARMA PROJECT emblem of the terminal printed on one breast
// (bunker/screen.ts, an emblem of our own), a name tag sewn on the other, DESMOND. Posed once and
// baked, drawn only, in the plan's frame (bunker/index.ts turns it): he sits clear of where a
// runner presses the button.
import { BUNKER, ZED } from '../../shared/beach';
import { noise } from '../../shared/relief';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { CH } from '../features';
import { SHIN, SOLE, THIGH } from '../gait/maths';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, PARENT, axis, mul, solve, turn } from '../rig';
import type { Quat } from '../rig';
import { REGION, eyesOf, palette } from '../skin/head';
import { body, skin } from '../skin/pose';
import { createRunner } from '../soldier/runner';
import { stance } from '../soldier/stance';
import { gloves } from '../soldier/hands';
import { Verts } from '../verts';
import type { Out } from '../station/kit';
import { vert } from '../station/kit';
import { GLYPH } from './font';
import { LOGO } from './screen';

/** His jumpsuit, white gone grey with the years; its legs and belt the same cloth. */
const SUIT = [0.78, 0.77, 0.7];
/** His skin: pale, not white (the user, 2026-11-30). */
const SKIN = [0.72, 0.6, 0.52];
/** His hair, grey gone white, and the thin of it on his scalp: half the skin showing through. */
const HAIR = [0.6, 0.61, 0.63];
const SCALP = SKIN.map((v, i) => (v + HAIR[i]) / 2);
const INK = [0.05, 0.06, 0.07];
const TAG = [0.85, 0.82, 0.7];
/** The jumpsuit's trimmings: its stitching, its zip's steel, its webbing belt, an old stain. */
const STITCH = SUIT.map(v => v * 0.66);
const ZIP = [0.42, 0.42, 0.4];
const BELT = [0.3, 0.27, 0.2];
const STAIN = [0.56, 0.5, 0.36];

/** The name on his tag. */
export const NAME = 'DESMOND';
/** Where the chair stands in the plan, x from the computer room's far wall and z from the centre line, and its seat's height. */
export const SEAT = [-3.0, 1.4, 0.55];
/** The chair's back: how far behind the seat's middle its front is, its half width and its top over the floor. */
const [BACK, HALF, TOP] = [0.22, 0.26, 1.07];
/** How far over the seat point the rider's pose sits on its cushion (gait/rover.test.ts' CUSHION). */
const CUSHION = 0.13;
/** The skin's level of detail: the near one, as the wreck's captain. */
const LOD = 1;
/** The prints' dot on his chest, metres: the emblem's and the tag's. */
const [DOT, FINE] = [0.003, 0.0017];
/** The layer of an unlit glow: the light in his eyes, dropped. */
const GLOW = -2;

const add = (a: Vec3, b: Vec3, k = 1): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** A small hash in [0, 1). */
const hash = (i: number, j: number) => {
  const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return h - Math.floor(h);
};

/** A flat square round `c`, `a` and `b` its half sides, facing along `n`. */
const square = (o: Out, c: Vec3, a: Vec3, b: Vec3, n: Vec3, rgb: number[]) => {
  const p = [
    add(add(c, a, -1), b, -1),
    add(add(c, a), b, -1),
    add(add(c, a), b),
    add(add(c, a, -1), b),
  ];
  const order = dot(cross(a, b), n) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  for (const k of order) {
    vert(o, p[k], n, rgb, -1);
  }
};

/**
 * The marine sat on a cushion whose top's middle is `at`, facing the plan's east, the floor at
 * `floor`: his skin and hands onto `o`, in the jumpsuit. Gives back his solved skeleton.
 */
const seated = (o: number[], at: Vec3, floor: number, lying = false) => {
  const p: PlayerState = {
    id: 7,
    x: at[0],
    y: at[1] - CUSHION,
    z: at[2],
    vy: 0,
    // Yaw zero faces -z: -π/2 faces +x.
    yaw: -Math.PI / 2,
    pitch: -0.2,
    ground: false,
    ...STILL,
    mode: MODE.RIDE,
    ammo: -1,
    fists: true,
  };
  // The man, his hair short and thin on the skull: the few locks hang from it.
  const look = { role: 0, body: 0, hair: 1 };
  const r = createRunner(p, undefined, 0, look, true);
  for (let i = 0; i < 60; i++) {
    r.gait.update(p, 1 / 60);
  }
  const pose = r.gait.pose();
  const rot = pose.rot.slice();
  const Y = axis([0, 1, 0], pose.yaw);
  const bend = (j: number, a: Vec3, t: number) => (rot[j] = mul(rot[j], axis(a, t)));
  /** Sets the joint's turn in the world, brought into its parent's frame (pilot.ts hang()). */
  const world = (j: number, q: Quat) => {
    const [x, y, z, w] = solve({ ...pose, rot }).rot[PARENT[j]];
    rot[j] = mul([-x, -y, -z, w], mul(Y, q));
  };
  if (lying) {
    // Posed upright to be laid on his back (corpse()): straight, the head rolled to one side, the
    // legs out a little and one knee crooked, the left hand on his belly, the right arm flung out.
    bend(J.HEAD, [0, 0, 1], 0.55);
    bend(J.HEAD, [1, 0, 0], -0.15);
    for (const [t, out, knee] of [
      [J.THIGH_L, 0.08, 0.05],
      [J.THIGH_R, -0.12, 0.35],
    ]) {
      world(t, mul(axis([0, 0, 1], out), axis([1, 0, 0], knee)));
      world(t + 1, axis([0, 0, 1], out));
      world(t + 2, mul(axis([0, 0, 1], out), axis([1, 0, 0], -0.6)));
    }
    world(J.ARM_L, mul(axis([0, 0, 1], -0.15), axis([1, 0, 0], 0.25)));
    world(J.FOREARM_L, mul(axis([0, 1, 0], -0.9), axis([1, 0, 0], 1.45)));
    world(J.HAND_L, mul(axis([0, 1, 0], -0.9), axis([1, 0, 0], 1.45)));
    world(J.ARM_R, axis([0, 0, 1], 1.25));
    world(J.FOREARM_R, axis([0, 0, 1], 1.75));
    world(J.HAND_R, axis([0, 0, 1], 1.85));
  } else {
    // Sunk back in the chair, the head fallen forward and rolled to one side.
    bend(J.SPINE, [1, 0, 0], 0.2);
    bend(J.NECK, [1, 0, 0], -0.2);
    bend(J.HEAD, [1, 0, 0], -0.2);
    bend(J.HEAD, [0, 0, 1], 0.25);
    // A chair is higher than a rover's seat: the thighs out to where the shins stand plumb on the
    // floor, one foot slid a little further.
    for (const [t, slide] of [
      [J.THIGH_L, 0],
      [J.THIGH_R, 0.25],
    ]) {
      const hip = solve({ ...pose, rot }).pos[t][1];
      const reach = Math.cos(slide) * SHIN + SOLE;
      const th = Math.acos(Math.min(Math.max((hip - floor - reach) / THIGH, -1), 1));
      world(t, axis([1, 0, 0], th));
      world(t + 1, axis([1, 0, 0], slide));
      world(t + 2, axis([1, 0, 0], 0));
    }
    // His left hand in his lap: the upper arm a little ahead, the forearm along the thigh.
    world(J.ARM_L, mul(axis([0, 0, 1], -0.12), axis([1, 0, 0], 0.3)));
    world(J.FOREARM_L, mul(axis([0, 1, 0], -0.35), axis([1, 0, 0], 1.2)));
    world(J.HAND_L, mul(axis([0, 1, 0], -0.35), axis([1, 0, 0], 1.3)));
    // His right arm hangs by the chair, the forearm and the hand straight down.
    world(J.ARM_R, axis([0, 0, 1], 0.22));
    world(J.FOREARM_R, axis([0, 0, 1], 0.04));
    world(J.HAND_R, axis([0, 0, 1], 0));
  }
  const still = { ...pose, rot };
  r.gait = { ...r.gait, pose: () => still };
  // The lids shut, the jaw dropped.
  r.face.w[CH.BLINK] = 1;
  r.face.w[CH.BLINK_MID] = 0;
  r.face.w[CH.JAW] = 0.4;
  const { s } = stance(r);
  const colors = palette(SUIT, SCALP, eyesOf(p.id, look), false, SKIN, 0);
  for (const k of [REGION.PANTS, REGION.STRIPE, REGION.STRIPE_LOW, REGION.BELT]) {
    colors[k] = SUIT;
  }
  // Bare hands, as pale as his face.
  colors[REGION.GLOVE] = SKIN;
  const from = o.length;
  // Drawn into a Verts, as every frame's runners are, then appended: a plain array once through
  // skin() and gloves() leaves their hot loops polymorphic in V8, and the own hands then took 30
  // times longer to copy in every frame of the match (hulk/pilot.ts).
  const v = new Verts();
  skin(v, body(LOD, 0), s, colors, r.face.w);
  gloves(v, r, s, colors, LOD, false);
  for (let i = 0; i < v.length; i++) {
    o.push(v.a[i]);
  }
  // The cloth's texture (the user, 2026-11-30), on the suit's own vertices: lighter and darker in
  // patches, old stains, the grime of the floor on the legs.
  for (let i = from; i < o.length; i += STRIDE) {
    if (o[i + 6] !== SUIT[0] || o[i + 7] !== SUIT[1] || o[i + 9] !== SUIT[2]) {
      continue;
    }
    const [x, y, z] = [o[i], o[i + 1], o[i + 2]];
    const weave = 0.84 + 0.2 * noise(x * 14 + z * 9, y * 14 - z * 5, 3);
    const grime = 0.8 + 0.2 * Math.min(Math.max((y - floor - 0.1) / 0.5, 0), 1);
    const stain = Math.min(Math.max((noise(x * 5 - z * 3, y * 5 + z * 4, 11) - 0.6) * 3, 0), 0.75);
    [6, 7, 9].forEach((q, c) => {
      o[i + q] = (SUIT[c] + (STAIN[c] - SUIT[c]) * stain) * weave * grime;
    });
  }
  // The dead show no light: without the specks in his eyes.
  let to = from;
  for (let i = from; i < o.length; i += 3 * STRIDE) {
    if (o[i + 8] !== GLOW && o[i + STRIDE + 8] !== GLOW && o[i + 2 * STRIDE + 8] !== GLOW) {
      for (let k = 0; k < 3 * STRIDE; k++) {
        o[to + k] = o[i + k];
      }
      to += 3 * STRIDE;
    }
  }
  o.length = to;
  if (lying) {
    return s;
  }
  // Sat against the chair's back, not in it (bunker/props.ts: its front is BACK behind the seat's
  // middle, HALF either side, up to TOP over the floor): moved forward until his back clears it.
  let rear = Infinity;
  for (let i = from; i < to; i += STRIDE) {
    if (o[i + 1] > at[1] && o[i + 1] < floor + TOP && Math.abs(o[i + 2] - at[2]) < HALF) {
      rear = Math.min(rear, o[i]);
    }
  }
  const slip = Math.max(at[0] - BACK + 0.006 - rear, 0);
  for (let i = from; i < to; i += STRIDE) {
    o[i] += slip;
  }
  return { pos: s.pos.map(([x, y, z]): Vec3 => [x + slip, y, z]), rot: s.rot };
};

/**
 * Where he lies (the user, 2026-11-30: on the floor by his chair, not in it), in the plan: on his
 * back, his feet this far west of the chair's middle, his hips this far along z from it. Clear of
 * the console east of the chair, where a runner presses the button.
 */
export const LIE = [0.4, 0.35];

export const corpse = (o: number[]) => {
  const { ROOM, LOW } = BUNKER;
  const from = o.length;
  // Posed and dressed upright, high over the floor, then laid down (the end of this function).
  const s = seated(o, [ROOM[1] + SEAT[0], LOW + 2, ZED / 2 + SEAT[1]], LOW + 1, true);
  const end = o.length;

  // His hair: thin straight wisps of mid length from the skull, round the face, falling to the shoulders: on
  // his chest in front and down his back behind. The body's own frame: x to his right, -z ahead.
  const [hq, cq] = [s.rot[J.HEAD], s.rot[J.CHEST]];
  const crown = add(s.pos[J.HEAD], turn(hq, [0, 0.11, -0.01]));
  const ahead = turn(cq, [0, 0, -1]);
  const chest = add(s.pos[J.CHEST], turn(cq, [0, 0.1, 0]));
  const shoulders = s.pos[J.NECK][1] - 0.02;
  // Each hair is a thread (the user, 2026-11-30: fine as threads, many of them, none through his
  // head): it starts at the parting, lies on the skull, which a ray finds at each height, then
  // hangs plumb from where the head is widest, pushed out again by an ear or the neck, and is cut
  // at the shoulders. Round the head but before the face.
  const near: Vec3[][] = [];
  for (let i = from; i < end; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => [...o.slice(i + k * STRIDE, i + k * STRIDE + 3)] as Vec3);
    if (
      t.some(v => v[1] > shoulders - 0.12 && Math.hypot(v[0] - crown[0], v[2] - crown[2]) < 0.4)
    ) {
      near.push(t);
    }
  }
  /** How far along `d` from `eye` the body's skin is first met, or -1. */
  const reach = (eye: Vec3, d: Vec3): number => {
    let best = -1;
    for (const [p0, p1, p2] of near) {
      const [e1, e2] = [add(p1, p0, -1), add(p2, p0, -1)];
      const h = cross(d, e2);
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-12) {
        continue;
      }
      const tv = add(eye, p0, -1);
      const bu = dot(tv, h) / det;
      const q = cross(tv, e1);
      const bv = dot(d, q) / det;
      const t = dot(e2, q) / det;
      if (bu >= 0 && bv >= 0 && bu + bv <= 1 && t > 0 && (best < 0 || t < best)) {
        best = t;
      }
    }
    return best;
  };
  const face = turn(hq, [0, 0, -1]);
  const facing = Math.atan2(face[0], face[2]);
  const [HAIRS, FAR, OFF, WIDE] = [240, 0.4, 0.004, 0.0011];
  for (let k = 0; k < HAIRS; k++) {
    // Sparse: one in four is gone, the rest unevenly spread, 62 degrees clear each side of the nose.
    if (hash(k, 9) < 0.25) {
      continue;
    }
    const t = facing + ((62 + (236 * (k + hash(k, 5))) / HAIRS) * Math.PI) / 180;
    const out: Vec3 = [Math.sin(t), 0, Math.cos(t)];
    const side: Vec3 = [Math.cos(t), 0, -Math.sin(t)];
    const shade = 0.72 + 0.5 * hash(k, 4);
    const rgb = HAIR.map(c => c * shade);
    const foot = shoulders - 0.03 + 0.07 * hash(k, 2);
    const pts: Vec3[] = [];
    let r = 0;
    for (let y = crown[1] + 0.16; y > foot; y -= pts.length < 9 ? 0.018 : 0.045) {
      const eye: Vec3 = [crown[0] + out[0] * FAR, y, crown[2] + out[2] * FAR];
      const d = reach(eye, [-out[0], 0, -out[2]]);
      const skin = d < 0 ? 0 : FAR - d + OFF;
      if (!pts.length && d < 0) {
        // Over the top of the skull still.
        continue;
      }
      if (pts.length && skin > r + 0.05) {
        // A shoulder: it ends on it.
        break;
      }
      r = Math.max(r, skin);
      pts.push([crown[0] + out[0] * r, y, crown[2] + out[2] * r]);
    }
    for (let j = 0; j + 1 < pts.length; j++) {
      const v = add(pts[j + 1], pts[j], -1);
      const along: Vec3 = [v[0] / 2, v[1] / 2, v[2] / 2];
      const across: Vec3 = [side[0] * WIDE, 0, side[2] * WIDE];
      const n = cross(side, v);
      const l = Math.hypot(...n) || 1;
      const nn: Vec3 = [n[0] / l, n[1] / l, n[2] / l];
      const mid = add(pts[j], along);
      square(o, mid, along, across, nn, rgb);
      square(o, mid, along, across, [-nn[0], -nn[1], -nn[2]], rgb);
    }
  }

  // The prints on his chest, laid on the cloth: each dot is dropped onto the skin's triangles from
  // in front of him. Read from there, the columns run toward his left.
  const [right, up] = [turn(cq, [1, 0, 0]), turn(cq, [0, 1, 0])];
  const tris: Vec3[][] = [];
  for (let i = from; i < end; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => [...o.slice(i + k * STRIDE, i + k * STRIDE + 3)] as Vec3);
    const mid = add(add(add(t[0], t[1]), t[2]), chest, -3);
    if (dot(mid, mid) < 9 * 0.45 * 0.45) {
      tris.push(t);
    }
  }
  /** How far along `ahead` from the chest's middle the cloth is, on the line through (a, u): right of it and up it. */
  const cloth = (a: number, u: number): number => {
    const eye = add(add(chest, right, a), up, u);
    let best = -1;
    for (const [p0, p1, p2] of tris) {
      // Möller-Trumbore along `ahead`: the foremost hit.
      const [e1, e2] = [add(p1, p0, -1), add(p2, p0, -1)];
      const h = cross(ahead, e2);
      const det = dot(e1, h);
      if (Math.abs(det) < 1e-12) {
        continue;
      }
      const tv = add(eye, p0, -1);
      const bu = dot(tv, h) / det;
      const q = cross(tv, e1);
      const bv = dot(ahead, q) / det;
      if (bu >= 0 && bv >= 0 && bu + bv <= 1) {
        best = Math.max(best, dot(e2, q) / det);
      }
    }
    return best;
  };
  const [left, high] = [right.map(v => -v) as Vec3, up];
  const half = (v: Vec3, h: number): Vec3 => [v[0] * h, v[1] * h, v[2] * h];
  /** Dots of `size` round (a, u) on his chest, each laid on the cloth `lift` off it, `fill` of its cell. */
  const print = (
    dots: [number, number][],
    a: number,
    u: number,
    size: number,
    rgb: number[],
    lift: number,
    fill = 0.46,
  ) => {
    const [ic, jc] = [0, 1].map(
      q => (Math.min(...dots.map(d => d[q])) + Math.max(...dots.map(d => d[q]))) / 2,
    );
    const h = size * fill;
    for (const [i, j] of dots) {
      const [pa, pu] = [a + (ic - i) * size, u + (jc - j) * size];
      const d = cloth(pa, pu);
      if (d > 0) {
        const c = add(add(add(chest, right, pa), up, pu), ahead, d + lift);
        square(o, c, half(left, h), half(high, h), ahead, rgb);
      }
    }
  };
  // The emblem and DARMA PROJECT under it, on his right breast.
  print(LOGO, 0.075, 0.0, DOT, INK, 0.003);
  // The tag on his left breast: a strip of pale cloth sewn on, following his chest (a flat plate
  // cut into it), his name on it.
  const patch: [number, number][] = [];
  for (let i = 0; i < 17; i++) {
    for (let j = 0; j < 5; j++) {
      patch.push([i, j]);
    }
  }
  print(patch, -0.075, 0.05, 0.005, TAG, 0.0025, 0.56);
  const letters = [...NAME].flatMap((ch, k) =>
    (GLYPH[ch] ?? []).map(([i, j]): [number, number] => [6 * k + i, j]),
  );
  print(letters, -0.075, 0.05, FINE, INK, 0.0045);

  // The jumpsuit's details, laid on the cloth as the prints are. Its zip down the front, a row
  // of stitches either side, its pull at the collar.
  const G = 0.004;
  const zip: [number, number][] = [];
  const seams: [number, number][] = [];
  for (let j = 0; j < 96; j++) {
    zip.push([0, j]);
    if (j % 3) {
      seams.push([-3, j], [3, j]);
    }
  }
  print(zip, 0, -0.065, G, ZIP, 0.003, 0.5);
  print(seams, 0, -0.065, G, STITCH, 0.0025, 0.4);
  print(
    [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
    0,
    0.135,
    0.006,
    ZIP,
    0.005,
    0.6,
  );
  // A pocket under each breast: its outline stitched, a flap's line and a button.
  for (const sd of [-1, 1]) {
    const pocket: [number, number][] = [];
    for (let k = 0; k < 22; k++) {
      if (k % 3) {
        pocket.push([k, 0], [k, 21], [0, k], [21, k], [k, 5]);
      }
    }
    print(pocket, sd * 0.085, -0.15, G, STITCH, 0.0025, 0.4);
    print([[0, 0]], sd * 0.085, -0.117, 0.009, ZIP, 0.004, 0.5);
  }

  // What goes round him, each found on the skin from inside: the belt at his waist with its
  // buckle, the collar standing at his neck, a cuff at each wrist.
  const all: Vec3[][] = [];
  for (let i = from; i < end; i += 3 * STRIDE) {
    all.push([0, 1, 2].map(k => [...o.slice(i + k * STRIDE, i + k * STRIDE + 3)] as Vec3));
  }
  /** A band `w` wide round the axis `ax` through `c`, `lift` off the skin, in `n` lengths. */
  const hoop = (c: Vec3, ax: Vec3, w: number, rgb: number[], lift: number, n = 24) => {
    const l = Math.hypot(...ax);
    const d: Vec3 = [ax[0] / l, ax[1] / l, ax[2] / l];
    const ref: Vec3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const uv = cross(d, ref);
    const ul = Math.hypot(...uv);
    const u: Vec3 = [uv[0] / ul, uv[1] / ul, uv[2] / ul];
    const v = cross(d, u);
    const list = all.filter(t => Math.hypot(t[0][0] - c[0], t[0][1] - c[1], t[0][2] - c[2]) < 0.35);
    const radii: number[] = [];
    const outs: Vec3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI;
      const out = add(half(u, Math.cos(a)), half(v, Math.sin(a)));
      let best = -1;
      for (const [p0, p1, p2] of list) {
        const [e1, e2] = [add(p1, p0, -1), add(p2, p0, -1)];
        const h = cross(out, e2);
        const det = dot(e1, h);
        if (Math.abs(det) < 1e-12) {
          continue;
        }
        const tv = add(c, p0, -1);
        const bu = dot(tv, h) / det;
        const q = cross(tv, e1);
        const bv = dot(out, q) / det;
        const t = dot(e2, q) / det;
        if (bu >= 0 && bv >= 0 && bu + bv <= 1 && t > 0 && (best < 0 || t < best)) {
          best = t;
        }
      }
      radii.push(best);
      outs.push(out);
    }
    // Not out onto an arm that lies against him: no further than a third past the middle radius.
    const middle = radii.filter(t => t > 0).sort((p, q) => p - q)[Math.floor(n / 3)] ?? 0;
    const ring = radii.map((t, i): [Vec3, Vec3] | undefined =>
      t > 0 ? [add(c, outs[i], Math.min(t, middle * 1.3) + lift), outs[i]] : undefined,
    );
    for (let i = 0; i < n; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % n]];
      if (p && q) {
        const mid: Vec3 = [
          (p[0][0] + q[0][0]) / 2,
          (p[0][1] + q[0][1]) / 2,
          (p[0][2] + q[0][2]) / 2,
        ];
        const nn = add(p[1], q[1]);
        const along = half(add(q[0], p[0], -1), 0.5);
        square(o, mid, along, half(d, w / 2), nn, rgb);
        square(o, mid, along, half(d, w / 2), half(nn, -1), rgb);
      }
    }
  };
  const spine = add(s.pos[J.CHEST], s.pos[J.SPINE], -1);
  hoop(add(s.pos[J.SPINE], spine, 0.15), spine, 0.045, BELT, 0.004, 32);
  const waist = cloth(0, -0.27);
  if (waist > 0) {
    print([[0, 0]], 0, -0.27, 0.05, ZIP, 0.008, 0.5);
    print([[0, 0]], 0, -0.27, 0.03, BELT, 0.0095, 0.5);
  }
  const neck = add(s.pos[J.HEAD], s.pos[J.NECK], -1);
  hoop(
    add(s.pos[J.NECK], neck, 0.12),
    neck,
    0.04,
    STITCH.map(v => v * 1.25),
    0.007,
    20,
  );
  for (const [hand, fore] of [
    [J.HAND_L, J.FOREARM_L],
    [J.HAND_R, J.FOREARM_R],
  ]) {
    const arm = add(s.pos[hand], s.pos[fore], -1);
    hoop(add(s.pos[hand], arm, -0.12), arm, 0.03, STITCH, 0.003, 14);
  }

  // Laid on his back: a quarter turn about z, his front (+x) up and his head west, then onto the
  // floor beside the chair, his feet LIE[0] west of it. Normals turn with him.
  const [cx, cz] = [ROOM[1] + SEAT[0], ZED / 2 + SEAT[1]];
  let [lo, east] = [Infinity, -Infinity];
  for (let i = from; i < o.length; i += STRIDE) {
    [o[i], o[i + 1]] = [-o[i + 1], o[i]];
    [o[i + 3], o[i + 4]] = [-o[i + 4], o[i + 3]];
    lo = Math.min(lo, o[i + 1]);
    east = Math.max(east, o[i]);
  }
  const hip = s.pos[J.SPINE][2];
  const [dx, dy, dz] = [cx - LIE[0] - east, LOW + 0.004 - lo, cz + LIE[1] - hip];
  for (let i = from; i < o.length; i += STRIDE) {
    o[i] += dx;
    o[i + 1] += dy;
    o[i + 2] += dz;
  }
};
