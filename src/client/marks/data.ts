// The numbers of the marks shots leave on the world (the user, 2026-12-28): which shape each weapon
// leaves on each material, how big and how strong. How many are kept is details/data.ts'.
import type { WorldDef } from '../../shared/world';
import { SURFACE } from '../sfx/surface/data';

/** The shapes the shader draws (glsl.ts). */
export const SHAPE = {
  /** Burnt by a hot ball: ragged, three flat tones. */
  SCORCH: 0,
  /** An explosion's soot, in streaks away from it. */
  SOOT: 1,
  /** A chip out of stone or wood: a dark hole in a pale broken lip. */
  CHIP: 2,
  /** A dent in metal: a dark hole, bare bright metal round it. */
  DENT: 3,
  /** Glass starred: thin pale cracks round a hole. */
  STAR: 4,
  /** A blade's cut: narrow, dark, one pale lip. */
  GASH: 5,
  /** Sand or dust pushed in: soft, with no broken edge. */
  DIMPLE: 6,
} as const;

/**
 * How a map's walls take a mark (the user, 2026-12-28), added to its shape: Seraphfall's are too dark
 * for a dark mark, so its broken edge bares PALE stone; soot on Tranquility's hull is kept TIGHT, in
 * one patch, as its islands read as camouflage. Their floors take the plain marks.
 */
export const STYLE = { PLAIN: 0, PALE: 8, TIGHT: 16 } as const;
export const WALLS: Partial<Record<NonNullable<WorldDef['scenery']>, number>> = {
  seraph: STYLE.PALE,
  moon: STYLE.TIGHT,
};
/** The radius of soot in the TIGHT style, of the plain one's. */
export const TIGHT_R = 0.62;
/** The most a wall's normal looks up or down. */
export const UPRIGHT = 0.5;

/** A mark: its shape, its radius (m), its strength (0 to 1). */
type Left = readonly [shape: number, r: number, k: number];

const { SCORCH, CHIP, DENT, STAR, GASH, DIMPLE } = SHAPE;
/** A burn on the materials in SURFACE order (stone, metal, wood, glass, soft, sand, dust): paler on loose ground, which it only bakes. */
const burn = (r: number): Left[] =>
  [1, 0.85, 1, 0.6, 1, 0.7, 0.75].map((k, m) => [SCORCH, m === SURFACE.GLASS ? r * 0.8 : r, k]);
/** Lead of radius `r` on each of them. */
const lead = (r: number): Left[] => [
  [CHIP, r, 1],
  [DENT, r * 0.9, 1],
  [CHIP, r * 0.9, 1],
  [STAR, r * 2.2, 0.9],
  [DIMPLE, r * 0.7, 1],
  [DIMPLE, r * 1.5, 0.9],
  [DIMPLE, r * 1.5, 0.9],
];

/** What each kind of shot (STRUCK) leaves on each material (SURFACE); nothing on the sea (IMPACT.WATER, past the end). */
export const LEFT: readonly (readonly Left[])[] = [
  burn(0.17),
  burn(0.14),
  burn(0.13),
  lead(0.085),
  lead(0.07),
  [
    [GASH, 0.15, 1],
    [GASH, 0.14, 0.9],
    [GASH, 0.15, 1],
    [STAR, 0.17, 0.9],
    [GASH, 0.13, 1],
    [DIMPLE, 0.12, 1],
    [DIMPLE, 0.12, 1],
  ],
];

/** How far each mark's radius is off its own, either way. */
export const VARY = 0.18;

/** The soot's radius (m) of a rocket or a rocket launcher's grenade, of a hand or rifle grenade (times its size), and the most of any. */
export const SOOT_MAX = 4;
/** Soot's strength. */
export const SOOT_K = 0.95;

/** Seconds a mark fades out over at the end of its life, or once too many are kept. */
export const FADE = 3;
/** Marks over the level's cap that may still be fading out: a share of it. */
export const SPARE = 0.15;

/**
 * Triangles a mark may take of the drawn faces it lies on: a small mark, and soot, drawn smaller
 * when the faces under it are finer than that.
 */
export const SHOT_TRIS = 20;
export const BOOM_TRIS = 384;

/** How far before and behind where the shot stopped the drawn face is looked for (m): the solid boxes of a carved map are not what is drawn. */
export const REACH = [0.5, 0.6];
/** The least a face looks the way the struck one does (the cosine) to take a small mark, and how far off its plane in radii. */
export const FACING = 0.4;
export const DEPTH = 0.6;
/** How far past what it burst against an explosion's soot still lies (m): the drawn walls are not flat where the solid ones are, yet nothing behind a wall may take any. */
export const PAST = 0.7;
/** How far off what it burst on an explosion's middle is brought (m), to look onto it. */
export const OFF = 0.35;
/** Tries at a smaller and smaller mark where the faces are too fine for its place. */
export const TRIES = 5;
export const SHRINK = 0.75;

/** A mark near others is fainter, by this for each, and none is left under LEAST: many shots at one spot do not make a black hole. */
export const CROWD = 0.6;
export const LEAST = 0.22;

/** Metres of a cell of the index of the map's faces (faces.ts), and the triangles indexed between two pauses. */
export const CELL = 2;
export const SLICE = 40_000;
