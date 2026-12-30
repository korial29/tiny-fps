import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { MOTTLED, add, cross, mix, unit } from '../mesh';
import type { Vec3 } from '../mesh';

import { CUFF, CUFF_NEAR, CUFF_SIDES } from '../skin/lofts';
import { WRIST_X } from '../skin/data/arm';

/** The xeno's cuff, the last ring of its wrist. */
const CUFF_X = WRIST_X[WRIST_X.length - 1];
import { X } from './constants';
import {
  BARE,
  BONES,
  CLAW_L,
  CUP,
  FINGER_R,
  FINGER_SIDES,
  HUNTER_CLAW,
  KNEE,
  KNEE_FIST,
  KNEE_SHARP,
  LANK,
  LENGTH,
  LENGTH_X,
  LITE,
  THICK,
  THICK_X,
  THUMB,
  THUMB_WIDE,
  WRIST,
  clench,
  finger,
  phalanges,
  tube,
} from './fingers';
import type { Claws, Ring } from './fingers';
import { PALM_END, palmAt, palmNormal, palmSkin } from './palm';
import { gear, sinews } from './gear';
import { HAND_SKIN, HIDE_TO, hideAt } from './hide';
import { THENAR, mound } from './mound';
import { along } from './reach';
import { HAND_SPOT, handSpots } from './spots';
import { webs } from './webs';
import { weld } from './weld';
import type { Root } from './weld';
import {
  BACK_TONE,
  CLAW_DROP,
  CLAW_FROM,
  CLAW_FROM_X,
  CLAW_RINGS,
  CLAW_STRAIGHT,
  CLAW_TURN,
  CLAW_UP,
  CLAW_UP_SHORT,
  FINGER_TONE,
  FLESH_X,
  HORN,
  KNUCKLES,
  NAIL,
  NAIL_AT,
  NAIL_HAIR,
  NAIL_LONG,
  NAIL_MIX,
  NAIL_PINK,
  NAIL_RINGS,
  NAIL_RISE,
  NAIL_SIDES,
  NAIL_TAPER,
  NAIL_WIDE,
  PALM_LEAN,
  PALM_RINGS,
  PALM_RINGS_X,
  PALM_TIP,
  ROOT_TILT,
  ROOT_X,
  ROOT_Y,
  SHORT_CLAW,
  TALON,
  TALON_ROOT,
  TALON_TIP,
  SINEW_LIGHT,
  TENDON,
  TENDON_IN,
  TENDON_SUNK,
  TENDON_WRIST,
  TONE_IN,
  TONE_SIDE,
  THUMB_CLAW,
  THUMB_L,
  THUMB_MAN,
  THUMB_ROOT,
  THUMB_X,
  WIDE_MOUND,
  WIDE_SHORT,
  WIDE_SPREAD,
  WIDE_THICK,
} from './data/glove';
import { CLAW_DARK } from '../xeno/data/body';
import { TUBE_BLUE, wet } from '../xeno/data/common';

/**
 * A hand built in its own space: ten numbers a vertex, and its claws in their order, the numbers from
 * `from` to `to`, out of `at`.
 */
export interface Built {
  v: Float64Array;
  claws: { from: number; to: number; at: Vec3 }[];
}
/** How far the tendon to the finger rooted at `at` across the hand stands out of its back at (x, z): a line from the middle of the wrist, fanning out to the knuckle and rising toward it. */
const tendon = (x: number, z: number, at: number) => {
  const u = clamp(z / KNUCKLES);
  return (
    TENDON[0] *
    (TENDON_WRIST + (1 - TENDON_WRIST) * u) *
    Math.exp(-0.5 * ((x - at * (TENDON_IN + (1 - TENDON_IN) * u)) / TENDON[1]) ** 2)
  );
};

/**
 * The build's vertices as they come, kept from build to build and grown when a hand needs more: a
 * hand is some 100 000 numbers, and a plain array pushed to that size, then copied out, was a third
 * of its build and most of its garbage (2026-12-18).
 */
let into = new Float64Array(1 << 17);

/**
 * The parts of a hand no grip moves (the palm's skin, the glove's shell, plate and strap), as they
 * were written, by what they are made of: a new curl, point or push copies them in rather than
 * building them again. They were some third of a hand's build (2026-12-19), and a grip easing in
 * steps builds a new hand at each (grip-steps.ts). With the palm's skin, the last ring it gives back.
 */
const STILL_PARTS = new Map<string, { v: Float64Array; skin: [Vec3, Vec3][] }>();
/** Kinds of still parts kept: a key per glove colour, more than any room shows. */
const STILL_KEPT = 64;

/** hand()'s vertices in the hand's own space: position, normal, colour and layer, ten numbers each. */
export const shape = (
  curl: number,
  tint: number[],
  point: number,
  push: number,
  to: Vec3 | undefined,
  bare: number[],
  cup: number,
  lite: boolean,
  lights: boolean,
  clawStyle: Claws = false,
  spread = 1,
  hook = 0,
  little = 0,
  kote?: number,
  /** Each digit's own curl, index to little then the thumb, for `curl` (the xeno's own hands, claws.ts). */
  each?: readonly number[],
): Built => {
  /** Finger i's phalanges (index to little): the index straightened by `point`, the little finger closed by `little`. */
  const bones = (i: number) =>
    i === 3 && little
      ? phalanges(curl + (0.95 - curl) * little, i, spread, hook * (1 - little))
      : phalanges(each ? each[i] : i ? curl : curl * (1 - point), i, spread, hook);
  const claws = clawStyle === true;
  if (claws) {
    tint = wet();
  }
  const shortClaws = clawStyle === 'short';
  const talons = clawStyle === 'talon' || clawStyle === 'hide-talon';
  // The Hunter's bare hand, his hide on it (his nails, or his zombie's talons).
  const hunter = shortClaws || clawStyle === 'hide-talon';
  // A spread hand's joints bend sharply (the user, 2026-11-23), the others' softly.
  // A fist's too, the more the further past a grip it closes.
  const knee = spread > 1 ? KNEE_SHARP : KNEE + (KNEE_FIST - KNEE) * clench(curl);
  // A fist's joints are pressed flat inside (finger()'s `crease`).
  const fold = spread > 1 ? 0 : clench(curl);
  /** How spread the hand is, 0 to 1 (fully by a spread of 5): its thumb, mound and index follow. */
  const wide = Math.min(1, Math.max(0, (spread - 1) / WIDE_SPREAD));
  /** The numbers written into `into`. */
  let o = 0;
  const grown: { from: number; to: number; at: Vec3 }[] = [];
  const [FS, CS] = lite ? [4, CUFF_NEAR] : [FINGER_SIDES, CUFF_SIDES];
  let paint = (_: number) => tint;
  // The xeno's in its wet chitin (wet()).
  let layer = claws ? TUBE_BLUE : -1;
  const hide = hunter && !lite;
  /** A point and a direction in hand space, in `paint` of its ring. */
  /** hideAt()'s two numbers for each vertex of the Hunter's skin: worked out once a vertex, not once a corner of each triangle round it (its sines were half of the hand's build). */
  const dyed = new Map<Vec3, number[]>();
  /** One vertex's ten numbers at the end of `into`. */
  const write = (
    x: number,
    y: number,
    z: number,
    m: number,
    n: number,
    w: number,
    r: number,
    g: number,
    b: number,
    l: number,
  ) => {
    if (o + 10 > into.length) {
      const a = new Float64Array(into.length * 2);
      a.set(into);
      into = a;
    }
    const v = into;
    v[o] = x;
    v[o + 1] = y;
    v[o + 2] = z;
    v[o + 3] = m;
    v[o + 4] = n;
    v[o + 5] = w;
    v[o + 6] = r;
    v[o + 7] = g;
    v[o + 8] = b;
    v[o + 9] = l;
    o += 10;
  };
  const put = (p: Vec3, d: Vec3, r = 0) => {
    // Read by index: destructured, the normal went through the array's iterator at each vertex.
    const m = d[0];
    const n = d[1];
    const w = d[2];
    const x = p[0];
    const y = p[1];
    const z = p[2];
    const c = paint(r);
    // The Hunter's bare skin takes his hide's gradient and grain (hideAt()), and the shader's skin
    // pass (HAND_SKIN): pores and a fine grain, on its place in the hand. His nails and spots keep
    // their own colour.
    if (hide && c === tint) {
      let dye = dyed.get(p);
      if (!dye) {
        dye = [0, 1];
        hideAt(dye, x, y, z);
        dyed.set(p, dye);
      }
      const l = dye[0];
      const k = dye[1];
      write(
        x,
        y,
        z,
        m,
        n,
        w,
        (c[0] + (HIDE_TO[0] - c[0]) * l) * k,
        (c[1] + (HIDE_TO[1] - c[1]) * l) * k,
        (c[2] + (HIDE_TO[2] - c[2]) * l) * k,
        HAND_SKIN,
      );
      return;
    }
    write(x, y, z, m, n, w, c[0], c[1], c[2], layer);
  };
  /**
   * The vertices `make` writes, kept under `key`: copied in on the next build of the same, with what
   * `make` gave back. Numbers copied are the numbers written, so the hand is the same to the bit.
   */
  const still = (key: string, make: () => [Vec3, Vec3][]): [Vec3, Vec3][] => {
    const had = STILL_PARTS.get(key);
    if (had) {
      if (o + had.v.length > into.length) {
        const a = new Float64Array(Math.max(into.length * 2, o + had.v.length));
        a.set(into);
        into = a;
      }
      into.set(had.v, o);
      o += had.v.length;
      return had.skin;
    }
    const from = o;
    const skin = make();
    if (STILL_PARTS.size >= STILL_KEPT) {
      STILL_PARTS.clear();
    }
    STILL_PARTS.set(key, { v: into.slice(from, o), skin });
    return skin;
  };
  // The palm starts as the sleeve's cuff does, vertex for vertex, its normals leaning to the fingers.
  const PALM = [
    // The xeno's on its flat wrist (WRIST_X): its width across the thumb's way, its depth the back's.
    claws
      ? [WRIST[1] - CUFF_X[0], CUFF_X[1] - WRIST[0], CUFF_X[4], CUFF_X[3]]
      : [WRIST[1] - CUFF[0], CUFF[1] - WRIST[0], CUFF[3], CUFF[4]],
    ...(claws ? PALM_RINGS_X : PALM_RINGS),
    PALM_TIP,
  ];
  const palm = ([z, y, a, b]: number[], k = 1): Ring => [
    [0, y, z],
    [a * k, 0, 0],
    [0, b * k, 0],
  ];
  // The palm up to WELD; from there a skin welds it to the four fingers' roots (weld(), below).
  // A whole hand's palm has a man's flesh on it (palmSkin()), a near runner's is a plain tube.
  // The xeno's keeps half of it: a lean hand.
  const FLESH_K = claws ? FLESH_X : 1;
  // The Hunter's bare hand shows its tendons on its back (TENDON), in a skin twice as fine round.
  const tendons = hunter
    ? (x: number, z: number) =>
        Math.max(
          tendon(x, z, ROOT_X[0]),
          tendon(x, z, ROOT_X[1]),
          tendon(x, z, ROOT_X[2]),
          tendon(x, z, ROOT_X[3]),
        ) -
        TENDON[0] * TENDON_SUNK
    : undefined;
  /** The xeno's palm: its back dark under its light sinews, plain at the cuff, the weld and inside. */
  const toned = (p: Vec3, d: Vec3) => {
    const on =
      clamp(d[1] * 2) *
      clamp((p[2] - PALM[0][0]) / TONE_IN) *
      clamp((PALM_END - p[2]) / TONE_IN) *
      clamp((TONE_SIDE - Math.abs(p[0])) / TONE_IN);
    const k = 1 + (BACK_TONE - 1) * on;
    const c = wet(k);
    write(p[0], p[1], p[2], d[0], d[1], d[2], c[0], c[1], c[2], layer);
  };
  // In the glove's colour, no layer (paint and layer as set above): only its kind and colour change it.
  const skin = lite
    ? []
    : still(`palm ${claws} ${hunter} ${tint}`, () =>
        palmSkin(PALM, CS, claws ? toned : put, PALM_LEAN, FLESH_K, tendons),
      );
  if (lite) {
    tube(
      [PALM[0], PALM[2]].map(r => palm(r)),
      CS,
      put,
      PALM_LEAN,
    );
  }
  // A whole glove (`bare` the glove's own colour, a space suit's) has no nails showing.
  const nail = bare === tint ? tint : mix(bare as Vec3, NAIL_PINK, NAIL_MIX);
  /** The xeno's fingers' colour ring by ring (FINGER_TONE). */
  const segments = claws ? FINGER_TONE.map(wet) : [];
  /** The rings of the last finger digit() drew (finger()). */
  let made: Ring[] = [];
  /** A finger's tube, its glove to ring BARE and bare beyond, and the nail on its tip. */
  const digit = (
    p: Vec3,
    ds: [Vec3, Vec3, Vec3],
    l: number,
    r: number,
    t: Vec3,
    from = 1,
    /** Its claw's length against CLAW_L, how hard it hooks down and its root's width (the thumb's: short, curled, fine). */
    [reach, hook, slim] = [1, 1, 1],
  ) => {
    // The thumb's as its mound up to where that ends.
    paint = claws ? k => segments[k <= from + 1 ? 0 : k] : k => (k < BARE ? tint : bare);
    // From where it leaves the palm, ring `from`: a weld skins its root.
    // The thumb's joints are not a fist's: no crease pressed in them.
    const all = finger(p, ...ds, l, r, t, +claws, knee, from == 1 ? fold : 0);
    made = all;
    const ks = lite
      ? [from, ...LITE.filter(k => k > from), all.length - 1]
      : all.map((_, k) => k).slice(from);
    tube(
      ks.map(k => all[k]),
      FS,
      (q, n, k) => put(q, n, ks[k]),
    );
    const d = ds[2];
    const j2 = along(along(p, ds[0], BONES[0] * l), ds[1], BONES[1] * l);
    const y = unit(cross(d, X));
    const x = cross(y, d);
    if (shortClaws) {
      // The Hunter's nails (the user, 2026-11-26: nails, long and pointed, not cones): a thin
      // plate arched across the finger, out of the skin on the back of the last phalanx, along it
      // to the tip, then free past it and drawn to a point, curving a little toward the palm.
      paint = () => HUNTER_CLAW;
      const l3 = BONES[2] * l;
      const [bed, free] = [NAIL.bed * l3, NAIL.free * reach];
      const ring = (k: number, wide: number, thick: number): Ring => {
        // `k` runs 0 to 1 over the nail's bed, the finger's own taper under it, then 1 to 2 past the tip.
        const out = Math.max(k - 1, 0);
        const c = add(
          along(j2, d, l3 - bed + bed * Math.min(k, 1) + free * out),
          y.map(
            v =>
              v * (r * (0.5 - NAIL_TAPER * Math.min(k, 1)) - free * NAIL.curve * hook * out * out),
          ) as Vec3,
        );
        const t = unit(add(d, y.map(v => -v * 2 * NAIL.curve * hook * out) as Vec3));
        const b = unit(cross(t, x));
        return [
          c,
          x.map(v => v * r * wide * slim) as Vec3,
          b.map(v => v * r * thick * slim) as Vec3,
        ];
      };
      tube(
        NAIL_RINGS.map(([k, w, t]) => ring(k, w, t)),
        // A thin plate: six sides are enough round it.
        lite ? 4 : NAIL.sides,
        (q, n) => put(q, n),
      );
      return;
    }
    if (clawStyle) {
      // A claw for the nail: from the back of the last phalanx, out past the tip and hooked down
      // toward the palm, tapering to a point.
      // A zombie's talon out of the split nail, long and a little hooked (TALON).
      const length = (talons ? TALON.length : shortClaws ? SHORT_CLAW : CLAW_L) * reach;
      hook *= talons ? TALON.hook : 1;
      const [root, tip] = talons ? [TALON_ROOT, TALON_TIP] : HORN;
      // From its root's colour to its point's, ring by ring.
      paint = k =>
        shortClaws
          ? HUNTER_CLAW
          : mix(root as Vec3, tip as Vec3, (k / (CLAW_RINGS.length - 1)) ** CLAW_DARK);
      const ring = (k: number, w: number): Ring => {
        const c = add(
          // On the finger's own axis, from just before its tip: one line from the finger into the claw.
          along(
            j2,
            d,
            BONES[2] * l * (talons ? TALON.from : shortClaws ? CLAW_FROM : CLAW_FROM_X) +
              length * k * (1 - CLAW_STRAIGHT * (hook - 1) * k),
          ),
          y.map(
            v =>
              v *
              (r * (talons ? TALON.up : shortClaws ? CLAW_UP_SHORT : CLAW_UP) -
                length * CLAW_DROP * hook * k * k),
          ) as Vec3,
        );
        const t = unit(add(d, y.map(v => -v * CLAW_TURN * hook * k) as Vec3));
        const b = unit(cross(t, x));
        const wide = r * w * slim;
        return [c, x.map(v => v * wide) as Vec3, b.map(v => v * wide) as Vec3];
      };
      const from = o;
      // The xeno's polished: a sharp highlight and a clear coat its skin has not.
      const under = layer;
      layer = claws ? MOTTLED : layer;
      tube(
        CLAW_RINGS.map(([k, w]) => ring(k, w)),
        lite ? 4 : FS,
        (q, n, k) => put(q, n, k),
      );
      layer = under;
      grown.push({ from, to: o, at: ring(CLAW_RINGS[0][0], 1)[0] });
      return;
    }
    if (lite) {
      return;
    }
    paint = () => nail;
    // The nail: an oval on the back of the last phalanx, toward its tip, a hair out of it.
    const c = add(
      along(j2, d, BONES[2] * l * NAIL_AT),
      y.map(v => v * (r * NAIL_RISE + NAIL_HAIR)) as Vec3,
    );
    const rim = (k: number): Vec3 =>
      add(
        c,
        add(
          x.map(v => v * r * NAIL_WIDE * Math.cos((k * TAU) / NAIL_SIDES)) as Vec3,
          d.map(v => v * NAIL_LONG * Math.sin((k * TAU) / NAIL_SIDES)) as Vec3,
        ),
      );
    for (let k = 0; k < NAIL_SIDES; k++) {
      for (const q of [c, rim(k), rim(k + 1)]) {
        put(q, y);
      }
    }
  };
  /** Each finger's ring where it leaves the palm: its middle and its vertices, as finger() places them. */
  const roots: Root[] = [];
  const nexts: Ring[] = [];
  /** Each finger's rings as drawn (finger()). */
  const drawn: Ring[][] = [];
  for (let i = 0; i < 4; i++) {
    // `point` straightens the index out of the fist, to press a button.
    const ds = bones(i);
    const at: Vec3 = [ROOT_X[i], ROOT_Y, KNUCKLES];
    // A spread hand's lifted first bones leave the palm along it, not tilted with them: no dip
    // behind their root (the user, 2026-11-23).
    const t = unit(add(ds[0], [0, 0, 1 + ROOT_TILT * wide]));
    // The xeno's long and lean (the user's picture, 2026-11-17: a skeleton's hand).
    const [fl, fr] = claws
      ? [0.04 * LENGTH_X[i] * LANK, FINGER_R * THICK_X[i]]
      : [0.04 * LENGTH[i], FINGER_R * THICK[i]];
    digit(at, ds, fl, fr, t);
    // The rings digit() drew it with: finger() of the same, worked out once (2026-12-19).
    const rings = made;
    drawn.push(rings);
    // The root ring's own middle: its knuckle lifts it off `at`.
    const [c1, x, y] = rings[1];
    // The finger's next ring as it is drawn (digit()), for its root's normals (seamless, below).
    nexts.push(rings[lite ? LITE[0] : 2]);
    roots.push([
      c1,

      Array.from({ length: FS }, (_, k) => {
        const a = (k * TAU) / FS;
        return [0, 1, 2].map(d => c1[d] + x[d] * Math.cos(a) + y[d] * Math.sin(a)) as Vec3;
      }),
      unit(y),
      t,
    ]);
  }
  // The weld (the user, 2026-11-09: one piece, no joint): the palm's last ring zipped to the outline
  // of the four roots (their vertices that are not inside a neighbour), by angle round the palm's
  // axis; between two fingers it dips into a web.
  paint = () => tint;
  weld(put, lite, CS, FS, PALM, skin, roots, nexts, drawn);
  if (!lite) {
    webs(drawn, FS, put);
  }
  // The Hunter's hide goes on over his bare hands: its spots, along their edges.
  if (hunter && !lite) {
    paint = () => HAND_SPOT;
    handSpots(
      (a, z) => [palmAt(PALM, a, z, FLESH_K, tendons), palmNormal(PALM, a, z, FLESH_K, tendons)],
      [PALM[0][0], PALM_END],
      drawn,
      put,
    );
    paint = () => tint;
  }
  // `push` (0 to 1) reaches the thumb's tip out along `to`, onto the katana's button.
  // A spread hand (`spread` past 1, the Hunter's disc) swings its thumb out to the side as well,
  // fully by a spread of 5 (`wide`).
  const [d1, d2] = THUMB.map(([open, fist], k) => {
    const d = unit(
      mix(
        unit(mix(unit(mix(open, fist, each ? each[4] : curl)), CUP[k], cup)),
        THUMB_WIDE[k],
        wide,
      ),
    );
    return k && to ? unit(mix(d, to, push)) : d;
  });
  const tp = THUMB_ROOT;
  // The thumb's thickness, the spread of its foot on the palm and its mound's height; a spread
  // hand's (the user 2026-11-23) shorter, thicker at its foot, on a fuller mound.
  const [tr, SPREAD, ball] = claws ? THUMB_X : THUMB_MAN;
  const [TL, TR, MOUND] = [
    THUMB_L * (1 - WIDE_SHORT * wide),
    tr * (1 + WIDE_THICK * wide),
    ball * (1 + WIDE_MOUND * wide),
  ];
  digit(tp, [d1, d2, d2], TL, TR, d1, THENAR, THUMB_CLAW as Vec3);
  // Its rings as digit() drew them: from THENAR on, no crease, the same finger() as the mound's.
  const thumb = made;
  // The thumb's mound (the user, 2026-11-09: the thumb shows the most, holding a gun): from a
  // footprint on the palm round its root, its ring there pushed out onto the palm's surface, a
  // skin swells into the thumb halfway along its first bone. One piece with the palm.
  paint = () => tint;
  mound(put, {
    // As the thumb is drawn (digit()): the xeno's thin bone, or the mound ended in a step.
    rings: thumb,
    tp,
    spread: SPREAD,
    swell: MOUND,
    wide,
    lite,
    sides: FS,
    palm: PALM,
    flesh: FLESH_K,
    tendons,
  });
  // The xeno's tendons over the back of its hand: each from the wrist straight to its
  // finger's root and on along the finger's first bone (the user, 2026-11-17: in line with it).
  if (claws && !lite) {
    paint = () => wet(SINEW_LIGHT);
    sinews(put, PALM, roots, (f: number) => bones(f)[0]);
  }
  // No glove's shell, plate or strap on a near hand, nor on the xeno's bare one; a zombie keeps
  // his glove's.
  if (lite || (clawStyle && clawStyle !== 'talon')) {
    return { v: into.slice(0, o), claws: grown };
  }
  // A man's glove (no claws, a whole hand, the Hunter's bare one never): its lights, kote and colour.
  still(`gear ${lights} ${kote} ${tint}`, () => {
    gear(
      put,
      PALM,
      palm,
      tint,
      lights,
      CS,
      f => (paint = f),
      l => (layer = l),
      kote,
    );
    return [];
  });
  return { v: into.slice(0, o), claws: grown };
};
