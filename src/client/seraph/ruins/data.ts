// Seraphfall's ruins in numbers (docs/SERAPH.md, the user, 2026-12-15): the Gothic choir fallen
// round each camp. Where its walls, piers and block stand is shared/seraph/ruins.ts'; here, how
// they are drawn: the stone, the courses, the shafts, the windows' bays and how broken each is,
// the rose, the flying buttresses' stubs and the rubble. Red's; blue's is its mirror. Metres
// unless said; heights over the sill (shared SILL, 4 m over the perch) unless said.
import { FOOT, type Wall } from '../../../shared/seraph/ruins';

/** Pale weathered limestone, its dark (joints, rain streaks, the soiled foot). */
export const LIME = [0.8, 0.76, 0.68];
export const LIME_DARK = [0.52, 0.47, 0.41];

/** The wall's face: a plinth course proud of it, then courses of ashlar, each a little convex. */
export const PLINTH = { h: 0.5, out: 0.12, chamfer: 0.18 };
export const COURSE = { h: 0.5, swell: 0.04, joint: 0.04 };
/** Metres between the face's columns along the wall. */
export const FACE_STEP = 1.5;
/**
 * The blind arcade along the wall's face under the windows: little pointed arches on shafts, proud
 * of the face by their radius (under SKIN). Its bays' width at most, its arches' springing over the
 * foot, and the shafts' and arches' radius.
 */
export const ARCADE = { w: 2, spring: 2.3, r: 0.1 };
/**
 * The ashlar the map's shader draws on the walls (glsl.ts STONY): its courses from the plinth's top
 * up (y, world metres), as high as the face's own (COURSE), and its blocks' length along the wall.
 */
export const ASHLAR = { y: FOOT + PLINTH.h + PLINTH.chamfer, h: COURSE.h, block: 1.15 };

/**
 * A pier's clustered shafts on its inner face: the middle one and the two either side, each
 * [radius, how far it stands proud of the face, offset along the wall from the pier's middle].
 * Proud by under SKIN: the face a runner runs along stays within it.
 */
export const SHAFTS = [
  [0.3, 0.14, 0],
  [0.13, 0.13, -0.52],
  [0.13, 0.13, 0.52],
];
/** How far under its box's top a pier's core breaks, at most, and its shafts' tops either way. */
export const PIER_BREAK = 1.4;
export const SHAFT_BREAK = [-1.8, -0.3];
/** The capital's band round a pier at the springing: its height and how far it stands out. */
export const CAPITAL = [0.35, 0.18];

/** The windows' plane (the middle of the wall) and the half-thickness of a spandrel's wall over an arch. */
export const SPANDREL = 0.5;
/** A window's arch rib: half its depth across the wall and half its width in the plane. */
export const RIB = [0.5, 0.36];
/** How far along its rib a broken arch still stands from each jamb, at most (a share of the rib). */
export const ARCH_REACH = 0.4;
/** The tracery's bars: half their depth and half their width. */
export const BAR = [0.22, 0.18];
/** How far a pointed arch's radius is the bay's width: 1 an equilateral arch, 0.5 a round one. */
export const POINT = 0.72;

export type Bay = {
  wall: Wall;
  /** From and to along the wall, between two piers (or a pier and the wall's end). */
  at: number[];
  /** A two- or three-light lancet, the rose behind the flag, or a stub of wall where a run breaks off. */
  kind: 'lancet' | 'rose' | 'stub';
  /** Where its arch springs (lancets), over the sill. */
  spring?: number;
  /** How many lights (lancets). */
  lights?: number;
  /** The broken top over the sill at its two ends: everything over that line fell. */
  brk: number[];
};

/** Red's bays, wall by wall. The rose's broken line falls left to right: a third of it is gone. */
export const BAYS: Bay[] = [
  { wall: 'back', at: [21.5, 26.6], kind: 'lancet', spring: 3.2, lights: 2, brk: [8.6, 6.2] },
  { wall: 'back', at: [28.2, 33], kind: 'lancet', spring: 3.2, lights: 2, brk: [3.6, 8.2] },
  { wall: 'back', at: [34.8, 45.2], kind: 'rose', brk: [9.4, 3.8] },
  { wall: 'back', at: [47, 53.2], kind: 'lancet', spring: 3.2, lights: 2, brk: [6.6, 2] },
  { wall: 'back', at: [54.8, 62.5], kind: 'lancet', spring: 3.6, lights: 3, brk: [2, 7.4] },
  { wall: 'west', at: [180.6, 184.6], kind: 'lancet', spring: 2.6, lights: 2, brk: [1.2, 3.4] },
  { wall: 'west', at: [186.2, 192], kind: 'lancet', spring: 2.8, lights: 2, brk: [3.4, 7] },
  { wall: 'east', at: [184.2, 185.2], kind: 'stub', brk: [0.5, 1.5] },
  { wall: 'east', at: [186.8, 187.6], kind: 'stub', brk: [1.2, 0.4] },
];
/** How far the broken line jags up and down, and the metres between its teeth. */
export const JAG = [0.75, 0.42];

/** The rose: its middle over the sill, its radius; its hub's, its spokes' and its foils'. */
export const ROSE = { y: 5.2, r: 3.9, hub: 0.75, spokes: 12, foil: [2.45, 0.6] };

/** A flying buttress's stub off a side pier: how far it reaches out, drops, and where it broke (0 to 1). */
export const FLYER = { out: 4.6, drop: 3.4, under: 1.3, half: [0.42, 0.32] };
export const FLYER_BREAK = [0.62, 0.8, 0.55, 0.72];

/**
 * The rubble at the walls' feet: [wall, along, size], each a stone lying within 0.45 m of the
 * face and under half a metre (what fit.test.ts's runners walk through is the perch's own height).
 */
export const RUBBLE: [Wall, number, number][] = [
  ['back', 22.4, 0.34],
  ['back', 25.2, 0.26],
  ['back', 31.6, 0.3],
  ['back', 47.8, 0.32],
  ['back', 50.6, 0.24],
  ['back', 56.6, 0.36],
  ['back', 60.4, 0.28],
  ['west', 182.4, 0.3],
  ['west', 187.4, 0.26],
  ['east', 186, 0.3],
];
