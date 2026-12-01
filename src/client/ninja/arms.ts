// The ninja's own weapons (the user, 2026-11-30): the shuriken, the yumi and its arrow, the
// bo-shuriken, the kunai and the smoke bomb. All of them are round: lathed profiles,
// capsules and rings, no box (the user: avoid squares and cubes). Each is built in its own frame,
// model space as place() takes it (x right, y up, -z forward), its grip at the origin, once per
// level of detail (0 far, 1 near, 2 in hand).
import { TAU } from '../../shared/physics';
import {
  DETAIL,
  GLOSS,
  SHINE,
  STRIDE,
  WEAVE,
  basis,
  dress,
  place,
  segment,
  smooth,
  solid,
} from '../mesh';
import type { Vec3 } from '../mesh';

export type Lod = 0 | 1 | 2;

/** Steel, dark iron, lacquer, bamboo, cord, feather. */
export const NINJA_STEEL = [0.62, 0.64, 0.68];
export const NINJA_IRON = [0.2, 0.21, 0.23];
export const LACQUER = [0.3, 0.05, 0.04];
export const BAMBOO = [0.66, 0.58, 0.33];
export const CORD = [0.16, 0.05, 0.05];
export const FEATHER = [0.85, 0.83, 0.78];

/** Sets the layer of the vertices of `v` from the float `from` on (place() keeps the source's). */
const layer = (v: number[], from: number, l: number) => {
  for (let i = from + 8; i < v.length; i += STRIDE) {
    v[i] = l;
  }
};

/** Appends a lathed profile ([radius, length] back to front, along -z from `at`), in `rgb` and `l`. */
const lathe = (
  out: number[],
  profile: [number, number][],
  lod: Lod,
  at: Vec3,
  rgb: number[],
  l = -1,
  axes = basis(0, 0),
  k: number | Vec3 = 1,
  /** Sides round, past the level's: a big round shape seen close needs more. */
  more = 2,
) => {
  const from = out.length;
  place(out, dress(smooth(profile, DETAIL[lod][0] + more), [1, 1, 1]), at, axes, [0, 0, 0], k, rgb);
  layer(out, from, l);
};

/** A ring (a torus) of radius `R` and thickness `r` round the axis forward of `axes`, at `at`. */
const ring = (
  out: number[],
  R: number,
  r: number,
  lod: Lod,
  at: Vec3,
  axes: [Vec3, Vec3, Vec3],
  rgb: number[],
  l = -1,
) => {
  const n = 4 + 2 * lod;
  // The tube's section, round it the other way from smooth()'s profile, so its normals face out.
  const section = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (-i * TAU) / n;
    return [R + r * Math.cos(a), r * Math.sin(a)];
  });
  lathe(out, section, lod, at, rgb, l, axes);
};

/** A capsule from `a` to `b`, `w` wide (or [across `side`, across the other way]). */
const rod = (
  out: number[],
  lod: Lod,
  a: Vec3,
  b: Vec3,
  side: Vec3,
  w: number | [number, number],
  rgb: number[],
  l = -1,
  radii = [1, 1],
) => {
  const from = out.length;
  // Cut flat at both ends: a round end would be stretched with the rod, past its ends.
  segment(out, solid(lod, 1, radii, [0, 0]), a, b, side, 1, w, rgb);
  layer(out, from, l);
};

const built = new Map<string, number[]>();
const once = (key: string, make: () => number[]) => {
  let v = built.get(key);
  if (!v) {
    built.set(key, (v = make()));
  }
  return v;
};

/**
 * A shuriken lying flat (its face up, +y), 13 cm across: four leaf-shaped points swept a little
 * round a ring with a hole, in polished steel, the ring in dark iron.
 */
export const shuriken = (lod: Lod): number[] =>
  once(`shuriken ${lod}`, () => {
    const out: number[] = [];
    // The ring: its axis up.
    ring(out, 0.016, 0.006, lod, [0, 0, 0], basis(0, Math.PI / 2), NINJA_IRON, SHINE);
    for (let k = 0; k < 4; k++) {
      // Each point a flattened cone out from the ring, swept 12° off the radius.
      const yaw = (k * TAU) / 4;
      const from = out.length;
      place(
        out,
        solid(lod, 0.05, [0.017, 0.013, 0.006, 0], [1, 0]),
        [Math.sin(yaw) * -0.014, 0, Math.cos(yaw) * -0.014],
        basis(yaw + 0.21, 0),
        [0, 0, 0],
        [1, 0.16, 1],
        NINJA_STEEL,
      );
      layer(out, from, SHINE);
    }
    return out;
  });

/**
 * A kunai, 25 cm, pointing forward: a flat leaf of a blade, a bead of a guard, a cord-wrapped
 * grip with its turns, and a ring for a pommel.
 */
export const kunai = (lod: Lod): number[] =>
  once(`kunai ${lod}`, () => {
    const out: number[] = [];
    const level = basis(0, 0);
    // The blade, flat across: wide to its belly, to a point.
    lathe(
      out,
      [
        [0, -0.004],
        [0.009, 0],
        [0.019, 0.03],
        [0.021, 0.055],
        [0.013, 0.1],
        [0, 0.135],
      ],
      lod,
      [0, 0, -0.06],
      NINJA_STEEL,
      SHINE,
      level,
      [1, 0.22, 1],
    );
    // The guard: a round bead.
    lathe(
      out,
      [
        [0, 0],
        [0.012, 0.002],
        [0.014, 0.008],
        [0.012, 0.014],
        [0, 0.016],
      ],
      lod,
      [0, 0, -0.045],
      NINJA_IRON,
      SHINE,
    );
    // The grip, wrapped in cord: a turn every 1.2 cm at close detail.
    const turns = lod == 2 ? 8 : lod == 1 ? 4 : 0;
    const grip: [number, number][] = [[0, 0]];
    for (let i = 0; i <= turns; i++) {
      const z = (0.095 * i) / Math.max(turns, 1);
      grip.push(
        [0.0095, z],
        ...(i < turns ? [[0.011, z + 0.095 / turns / 2] as [number, number]] : []),
      );
    }
    grip.push([0, 0.095]);
    lathe(out, grip, lod, [0, 0, 0.05], CORD, WEAVE);
    // The pommel's ring, upright, behind the grip.
    ring(out, 0.016, 0.0035, lod, [0, 0, 0.07], basis(Math.PI / 2, 0), NINJA_IRON, SHINE);
    return out;
  });

/** A bo-shuriken's length (m): its grip, where the fingers hold it, at the origin. */
export const SPIKE_LONG = 0.18;

/**
 * A bo-shuriken (the user, 2026-12-01, in place of a blowgun): an 18 cm spike of steel, round,
 * thickest past its middle and drawn to a needle point forward, its back third bound in cord with
 * a short red tuft.
 */
export const spike = (lod: Lod): number[] =>
  once(`spike ${lod}`, () => {
    const out: number[] = [];
    const back = 0.06;
    lathe(
      out,
      [
        [0, 0],
        [0.0032, 0.003],
        [0.0038, 0.06],
        [0.0046, 0.115],
        [0.0034, 0.15],
        [0, SPIKE_LONG],
      ],
      lod,
      [0, 0, back],
      NINJA_STEEL,
      SHINE,
      basis(0, 0),
      1,
      0,
    );
    lathe(
      out,
      [
        [0.0042, 0],
        [0.0052, 0.004],
        [0.0052, 0.046],
        [0.0042, 0.05],
      ],
      lod,
      [0, 0, back - 0.004],
      CORD,
      WEAVE,
      basis(0, 0),
      1,
      0,
    );
    lathe(
      out,
      [
        [0, -0.016],
        [0.0055, -0.003],
        [0.0025, 0.002],
      ],
      lod,
      [0, 0, back],
      LACQUER,
      -1,
      basis(0, 0),
      1,
      0,
    );
    return out;
  });

/** How far apart (rad) the bo-shuriken of a volley fan out in the hand. */
export const SPIKE_FAN = 0.2;

/** `n` bo-shuriken fanned in the hand plane from their grips, the middle one forward. */
export const spikes = (lod: Lod, n: number): number[] =>
  once(`spikes ${lod} ${n}`, () => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * SPIKE_FAN;
      place(out, spike(lod), [0.006 * (i - (n - 1) / 2), 0.004 * i, 0], basis(a, 0), [0, 0, 0], 1);
    }
    return out;
  });

/**
 * The yumi: its limbs above and below the grip (m), drawn the most at `draw` 1, and how high the
 * nock sits on the string above the grip's middle: the arrow rests on the top of the bow hand's
 * fist (on the thumb, as on a yumi), clear of the fingers round the grip, and `side` right of the
 * bow's middle there: laid against the limb, not through it (the user, 2026-12-02).
 */
export const YUMI = { up: 0.82, down: 0.52, bend: 0.13, pull: 0.5, nock: 0.065, side: 0.02 };

/** The nocked arrow's heading in the bow's frame (x right, -z forward) for a nock `back` behind the grip: past the limb on its right. */
export const rested = (back: number): Vec3 => {
  const l = Math.hypot(YUMI.side, back);
  return [YUMI.side / l, 0, -back / l];
};

/**
 * The bow's centre line at `s` (-1 the lower tip, 1 the upper), for a draw of 0 to 1: up and down
 * from the grip (the grip lower than the middle, as a yumi's), bowed forward, more as it is
 * drawn, the tips swept back.
 */
export const limb = (s: number, draw: number): Vec3 => {
  const y = s * (s > 0 ? YUMI.up : YUMI.down);
  const t = Math.abs(s);
  const z = -YUMI.bend * (1 + 0.45 * draw) * (1 - t * t) + 0.06 * t ** 6;
  return [0, y, z + YUMI.bend * (1 + 0.45 * draw)];
};

/**
 * The yumi upright, its grip at the origin, drawn by `draw` (0 to 1): lacquered limbs tapering to
 * the tips, a leather grip, the string from tip to tip pulled back to the nock, and an arrow nocked
 * when `nocked`.
 */
export const yumi = (lod: Lod, draw = 0, nocked = false): number[] => {
  const make = () => {
    const out: number[] = [];
    const n = [5, 8, 12][lod];
    const side: Vec3 = [1, 0, 0];
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n];
      const w = 0.014 - 0.007 * Math.abs((s0 + s1) / 2);
      rod(out, lod, limb(s0, draw), limb(s1, draw), side, [w, w * 0.62], LACQUER, GLOSS);
    }
    // The grip: rounded leather, a little thicker than the limbs, ending under the arrow (YUMI.nock)
    // so that it passes over it, not through it (the user, 2026-12-02).
    const top = YUMI.nock - 0.024;
    rod(out, lod, [0, -0.07, 0.003], [0, top, 0.003], side, 0.019, CORD, WEAVE, [0.9, 1, 1, 0.9]);
    // The string: tip to nock to tip, the nock pulled straight back.
    const [tip, low] = [limb(1, draw), limb(-1, draw)];
    const nock: Vec3 = [0, YUMI.nock, YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01];
    rod(out, 0, tip, nock, side, 0.0016, FEATHER);
    rod(out, 0, nock, low, side, 0.0016, FEATHER);
    if (nocked) {
      // From the nock on the string to its rest beside the limb (rested()).
      const [x, , z] = rested(nock[2]);
      place(out, arrow(lod), nock, basis(Math.atan2(-x, -z), 0), [0, 0, 0], 1);
    }
    return out;
  };
  // Built once per twelfth of a draw: drawing it moves the limbs in steps too small to see.
  const step = Math.round(draw * 12);
  draw = step / 12;
  return once(`yumi ${lod} ${step} ${+nocked}`, make);
};

/** The sight's bead: a bright pin, seen against sky and wall alike. */
export const BEAD = [1, 0.78, 0.12];

/**
 * The yumi's sight (the user, 2026-12-01), in the bow's frame: a dark iron bar off the left of the
 * grip, ending in a bright bead at `bead` seen end on, a ring round it. Drawn only in the own
 * view, where the bead sits on the look with the bow raised (view.ts SIGHT).
 */
export const bowSight = (lod: Lod, bead: Vec3): number[] =>
  once(`sight ${lod} ${bead.join()}`, () => {
    const out: number[] = [];
    const R = 0.014;
    const [x, y, z] = bead;
    // The bar ends in the bead, seen end on from the eye; the ring guards it.
    rod(out, lod, [-0.012, y, z], [x, y, z], [0, 1, 0], 0.004, NINJA_IRON);
    ring(out, R, 0.0016, lod, bead, basis(0, 0), NINJA_IRON);
    lathe(
      out,
      [
        [0, 0],
        [0.005, 0.0025],
        [0.005, 0.0075],
        [0, 0.01],
      ],
      lod,
      [x, y, z + 0.005],
      BEAD,
      -1,
      basis(0, 0),
      1,
      4,
    );
    return out;
  });

/** An arrow's length (m): its nock at the origin, its head forward. */
export const ARROW_LONG = 0.85;

/** An arrow: a bamboo shaft, a leaf head of steel, three white feathers at the nock. */
export const arrow = (lod: Lod): number[] =>
  once(`arrow ${lod}`, () => {
    const out: number[] = [];
    rod(out, lod ? 1 : 0, [0, 0, 0], [0, 0, -ARROW_LONG + 0.04], [1, 0, 0], 0.0045, BAMBOO);
    lathe(
      out,
      [
        [0, 0],
        [0.005, 0.004],
        [0.011, 0.022],
        [0, 0.055],
      ],
      lod,
      [0, 0, -ARROW_LONG + 0.04],
      NINJA_STEEL,
      SHINE,
      basis(0, 0),
      [1, 0.35, 1],
    );
    for (let k = 0; k < 3; k++) {
      // Each feather a long flat half-leaf off the shaft.
      const a = (k * TAU) / 3;
      const from = out.length;
      place(
        out,
        solid(lod ? 1 : 0, 0.12, [0, 0.016, 0.012, 0], [0, 0]),
        [Math.cos(a) * 0.006, Math.sin(a) * 0.006, -0.025],
        basis(0, 0, a),
        [0, 0, 0],
        [1, 0.12, 1],
        FEATHER,
      );
      layer(out, from, -1);
    }
    return out;
  });

/** A smoke bomb: a round shell of dark clay, a lacquered band and a short fuse. */
export const smokeBomb = (lod: Lod): number[] =>
  once(`smoke ${lod}`, () => {
    const out: number[] = [];
    // The shell: a sphere lathed about its upright axis, a little flattened, finer than the
    // level's own sides (the user: round, not faceted).
    const n = 4 + 3 * lod;
    const shell = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / n;
      return [0.04 * Math.sin(a), 0.037 * (1 - Math.cos(a))];
    });
    lathe(out, shell, lod, [0, -0.037, 0], NINJA_IRON, -1, basis(0, Math.PI / 2), 1, 2 + 3 * lod);
    // A lacquered band round its middle, and a collar where the fuse goes in.
    ring(out, 0.0395, 0.004, lod, [0, 0, 0], basis(0, Math.PI / 2), LACQUER, GLOSS);
    ring(out, 0.008, 0.004, lod, [0, 0.036, 0], basis(0, Math.PI / 2), LACQUER, GLOSS);
    // The fuse: a short cord, rounded at its end, leaning a little.
    const from = out.length;
    place(
      out,
      solid(lod, 0.028, [0.0035, 0.003], [0, 1]),
      [0, 0.036, 0],
      basis(0, 1.35),
      [0, 0, 0],
      1,
      CORD,
    );
    layer(out, from, WEAVE);
    return out;
  });
