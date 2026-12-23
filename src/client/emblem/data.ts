// The factions' emblems in numbers (the user, 2026-12-23): the Terran star, the Hyōkō ice crystal
// and the Krigare horned helm, for the statues and banners any map may stand (statue.ts,
// banner.ts). The outlines, the parts' order and the colours are those of the conquest's faction
// pick, demo/conquest/origins/emblem.ts PARTS, which src cannot import: change both together. As
// there, an emblem spans -1 to 1 with y DOWN; the relief (z, rise) is this folder's own.
import { ROLE } from '../../shared/kit';

export type P = readonly [number, number];
/** Colours from shade to light. */
export type Ramp = readonly [number[], number[], number[]];

interface Base {
  ramp: Ramp;
  /** How high its edge stands off the emblem's middle plane, and how much more its ridge does. */
  z: number;
  rise: number;
  /** Folded back from the emblem's middle line like a helm's face (KEEL). */
  keel?: boolean;
  /** Lighter (or darker) than its relief's light makes it, on the ramp from 0 to 1: the strong colours stay near its middle, or the sun fades them. */
  lift?: number;
  /** Lit from within: no shading, drawn as a light. */
  glow?: boolean;
}
/** Plates with a bevel `inset` wide round a flat top, or, with `apex`, facets rising to that point. */
export interface Plates extends Base {
  /** Each outline in order; an edge along x = 0 is a seam, joined to its mirror. */
  plates: readonly (readonly P[])[];
  inset?: number;
  apex?: P;
  /** Drawn at so many turns round the middle, and each one's mirror too. */
  turns?: number;
  mirror?: boolean;
}
/** A band round the middle of so many sides, from the radius r0 to r1 (its corners'), a ridge along it. */
export interface Band extends Base {
  band: readonly [r0: number, r1: number];
  sides: number;
}
/** A round horn and its mirror, along points [x, y, radius]. */
export interface Horn extends Base {
  horn: readonly (readonly [number, number, number])[];
}
export type Part = Plates | Band | Horn;

const hex = (...c: number[]) =>
  c.map(v => [16, 8, 0].map(s => ((v >> s) & 255) / 255)) as [number[], number[], number[]];
const STEEL = hex(0x1b2338, 0x8d9cc0, 0xf4f8ff);
const COBALT = hex(0x060c33, 0x2a49d8, 0xa9bcff);
const ICE = hex(0x07445c, 0x4fd6f0, 0xf2feff);
const DEEP_ICE = hex(0x04202f, 0x127393, 0x8feaff);
const IRON = hex(0x0f0a10, 0x4d3f4c, 0xcdb9c0);
const BONE = hex(0x3a2115, 0xb8966b, 0xfff0cf);
const BLOOD = hex(0x2a020e, 0xb3143f, 0xff8fab);
const SOCKET = hex(0x0a0609, 0x0a0609, 0x0a0609);
const EYE = hex(0xff5a4a, 0xff5a4a, 0xff5a4a);

/** The points of a figure of n corners, the radii `r` in turn round it, the first one up. */
const round = (n: number, ...r: number[]) =>
  Array.from({ length: n }, (_, i): P => {
    const a = (i * 2 * Math.PI) / n;
    const q = r[i % r.length];
    return [Math.sin(a) * q, -Math.cos(a) * q];
  });

/** A hexagon's corner radius from the distance to its sides, which face the crystal's arms. */
const HEX = 2 / Math.sqrt(3);

/** Each emblem's parts, from the back to the front. */
export const EMBLEMS: Readonly<Record<number, readonly Part[]>> = {
  // The Terran star over its fleet's ring, two wings of plates behind.
  [ROLE.MARINE]: [
    {
      plates: [
        [
          [0.3, -0.42],
          [0.99, -0.56],
          [0.88, -0.32],
          [0.3, -0.14],
        ],
        [
          [0.3, -0.1],
          [0.92, -0.24],
          [0.8, 0],
          [0.3, 0.14],
        ],
        [
          [0.3, 0.18],
          [0.82, 0.08],
          [0.68, 0.32],
          [0.3, 0.42],
        ],
      ],
      mirror: true,
      ramp: STEEL,
      z: 0.05,
      rise: 0.05,
      inset: 0.06,
    },
    { plates: [round(24, 0.64)], apex: [0, 0], ramp: COBALT, lift: -0.22, z: 0.07, rise: 0.12 },
    { band: [0.595, 0.725], sides: 32, ramp: STEEL, z: 0.1, rise: 0.05 },
    { plates: [round(10, 0.93, 0.36)], apex: [0, 0], ramp: STEEL, lift: 0.08, z: 0.17, rise: 0.17 },
    {
      plates: [round(10, 0.36, 0.14)],
      apex: [0, 0],
      ramp: COBALT,
      lift: -0.22,
      z: 0.32,
      rise: 0.09,
    },
  ],
  // The Hyōkō crystal: six arms with their barbs, round a hexagon sunk in its middle.
  [ROLE.NINJA]: [
    { band: [0.585, 0.655], sides: 36, ramp: DEEP_ICE, lift: -0.08, z: 0.03, rise: 0.03 },
    {
      plates: [
        [
          [0, -0.32],
          [0.1, -0.3],
          [0.36, -0.62],
          [0.28, -0.68],
          [0, -0.46],
        ],
        [
          [0, -0.597],
          [0.04, -0.58],
          [0.23, -0.84],
          [0.16, -0.88],
          [0, -0.72],
        ],
      ],
      turns: 6,
      mirror: true,
      ramp: DEEP_ICE,
      lift: -0.08,
      z: 0.05,
      rise: 0.05,
      inset: 0.04,
    },
    {
      plates: [
        [
          [0, -0.99],
          [0.105, -0.56],
          [0.075, 0],
          [-0.075, 0],
          [-0.105, -0.56],
        ],
      ],
      apex: [0, -0.56],
      turns: 6,
      ramp: ICE,
      lift: 0.14,
      z: 0.1,
      rise: 0.12,
    },
    // A band of six sides, each facing an arm.
    { band: [0.13 * HEX, 0.29 * HEX], sides: 6, ramp: ICE, lift: 0.14, z: 0.2, rise: 0.1 },
    {
      plates: [round(12, 0.13, 0.13 * HEX)],
      apex: [0, 0],
      ramp: DEEP_ICE,
      lift: -0.08,
      z: 0.2,
      rise: 0.02,
    },
  ],
  // The Krigare helm: bone horns raised, iron plates, the eyes lit, over two crossed blades.
  [ROLE.HUNTER]: [
    {
      plates: [
        [
          [-0.1, 0.02],
          [0.02, -0.1],
          [0.84, 0.78],
          [0.9, 0.97],
          [0.7, 0.9],
        ],
      ],
      apex: [0.8, 0.86],
      mirror: true,
      ramp: IRON,
      lift: -0.1,
      z: 0.04,
      rise: 0.07,
    },
    {
      horn: [
        [0.36, -0.26, 0.17],
        [0.62, -0.3, 0.15],
        [0.8, -0.46, 0.115],
        [0.86, -0.68, 0.075],
        [0.8, -0.95, 0.008],
      ],
      ramp: BONE,
      z: 0,
      rise: 0,
    },
    {
      plates: [
        [
          [0, -0.648],
          [0.16, -0.63],
          [0.37, -0.47],
          [0.47, -0.22],
          [0.49, 0.1],
          [0.42, 0.52],
          [0.22, 0.8],
          [0.13, 0.42],
          [0, 0.384],
          [0, -0.12],
        ],
      ],
      mirror: true,
      keel: true,
      ramp: IRON,
      lift: -0.1,
      z: 0.08,
      rise: 0.09,
      inset: 0.09,
    },
    {
      plates: [
        [
          [0.1, 0.14],
          [0.4, -0.02],
          [0.37, 0.12],
          [0.14, 0.22],
        ],
      ],
      mirror: true,
      keel: true,
      ramp: SOCKET,
      z: 0.18,
      rise: 0,
    },
    {
      plates: [
        [
          [0, -0.11],
          [0.1, -0.1],
          [0.5, -0.26],
          [0.52, -0.12],
          [0.12, 0.08],
          [0.07, 0.5],
          [0, 0.549],
        ],
      ],
      mirror: true,
      keel: true,
      ramp: BLOOD,
      lift: -0.26,
      z: 0.21,
      rise: 0.03,
      inset: 0.03,
    },
    {
      plates: [
        [
          [0, -0.76],
          [0.07, -0.6],
          [0.06, -0.12],
          [0, -0.12],
        ],
      ],
      mirror: true,
      keel: true,
      ramp: BONE,
      z: 0.31,
      rise: 0,
    },
    {
      plates: [
        [
          [0.16, 0.13],
          [0.37, 0.02],
          [0.35, 0.1],
          [0.17, 0.18],
        ],
      ],
      mirror: true,
      keel: true,
      ramp: EYE,
      glow: true,
      z: 0.2,
      rise: 0,
    },
  ],
};

/** A helm's face: how much it falls back a unit away from the middle line, and where it meets its `z`. */
export const [KEEL, KEEL_AT] = [0.4, 0.5];
/** How much its crown falls back a unit up, from this height on (y up): the brow's. */
export const [CROWN, BROW] = [0.3, 0.12];
/** The sides of a horn's front half, and how many times its points are cut to round it. */
export const [HORN_SIDES, HORN_CUTS] = [4, 2];

/**
 * The relief's own light, baked in its colours as the reference draws it, so that each facet keeps
 * its tone in daylight, indoors and in a red gloom: from the upper left (across, up, out), the
 * tone in the dark, what the light adds, and the most and least of it.
 */
export const LIGHT = [-0.55, 0.62, 0.56];
export const TONE = { dark: 0.26, lit: 0.8, least: 0.2, most: 0.98 };
/** The lit parts' strength (glow()). */
export const GLOW = 1.8;

// --- statue.ts, in the emblem's units ---

/** Where the emblem's middle stands over the statue's foot. */
export const MIDDLE = 1.12;
/** The stand's iron. */
export const STAND = [0.17, 0.17, 0.2];
/** The base: half its width and depth, its height, its chamfer. */
export const PLINTH = { w: 0.5, d: 0.27, h: 0.12, cut: 0.04 };
/** The neck on it by ROLE: half its width at the foot and at the top, how high its top is, half its depth at each. */
export const NECKS: Readonly<Record<number, readonly number[]>> = {
  [ROLE.MARINE]: [0.3, 0.2, 0.47, 0.17, 0.09],
  [ROLE.NINJA]: [0.28, 0.13, 0.23, 0.18, 0.13],
  [ROLE.HUNTER]: [0.2, 0.09, 0.75, 0.17, 0.14],
};

// --- banner.ts, in half widths of the cloth ---

/** The gilt of its edge and knobs, and its rod's iron. */
export const [BANNER_GILT, BANNER_IRON] = [
  [0.72, 0.56, 0.22],
  [0.16, 0.16, 0.18],
];
/** The pointed foot's height, the gilt's width along the sides, at the foot's corners and at its tip. */
export const [POINT, GILDED, CORNER, TIP] = [0.5, 0.08, 0.05, 0.1];
/** The emblem's half size, and how far its middle is under the cloth's top. */
export const [CREST, CREST_AT] = [0.8, 1.5];
/** The dark edge round the emblem, in the emblem's units, which parts it from a cloth of its own colour. */
export const HALO = 0.055;
export const HALO_RGB = [0.03, 0.03, 0.045];
/** Each part's height over the one behind it, metres: nothing shimmers at a player's distance. */
export const LAYER = 0.005;
/** How far behind its front a banner's back is, metres. */
export const BEHIND = 0.002;
/**
 * The banner's front lights itself, evenly, at this share of its colours (the user, 2026-12-23: too
 * dark in the shade), as if a lamp stood by it: a glow takes no light, so it is the same in the
 * shade, in full sun, where it cannot burn out, and in a red gloom. The rod and the back stay lit
 * by the map.
 */
export const LAMPED = 0.5;
/** The rod: over the cloth's top, half its length, its radius, its knobs' and its brackets' ones, and how far out these are. */
export const ROD_AT = { up: 0.06, half: 1.15, r: 0.035, knob: 0.06, bracket: 0.025, out: 0.85 };
/** The cloth's back, a part of its colour. */
export const BACK = 0.6;
