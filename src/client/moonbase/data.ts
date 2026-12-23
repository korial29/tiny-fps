// The moon base's dressing in numbers (docs/MOON.md): the colours, sizes and layouts its builders
// read. Shared colours and the base's frame are in constants.ts. Metres unless said.
import { ROLE } from '../../shared/kit';
import type { Pen } from '../drawn/stroke';

// --- console.ts ---

/** The console's shell, its plinth and its stool. */
export const [SHELL, PLINTH, SEAT] = [
  [0.13, 0.135, 0.15],
  [0.2, 0.205, 0.22],
  [0.05, 0.05, 0.06],
];

/** Its lavender screens, and the circuit's ink on them. */
export const CONSOLE_SCREEN = [0.62, 0.6, 1.05];
export const INKED = [0.04, 0.04, 0.09];

/** Pods in the ring, the angle between two, and how far the slab leans toward the middle. */
export const [PODS, STEP, LEAN] = [7, (38 * Math.PI) / 180, (32 * Math.PI) / 180];

/** The circuit on a screen: dark strips (u0, v0, u1, v1) on its 0.5 x 0.56 m, from its middle. */
export const CIRCUIT = [
  [-0.2, -0.22, 0.2, -0.2],
  [-0.2, 0.2, 0.2, 0.22],
  [-0.2, -0.22, -0.18, 0.22],
  [0.18, -0.22, 0.2, 0.22],
  [-0.12, -0.1, -0.1, 0.1],
  [0.1, -0.1, 0.12, 0.1],
  [-0.12, -0.01, 0.12, 0.01],
  [-0.02, 0.12, 0.02, 0.16],
  [-0.02, -0.16, 0.02, -0.12],
  [0.22, -0.05, 0.25, 0.05],
];

// --- crest.ts ---

/** The factions at red's base and at blue's when nobody says: a map with no conquest behind it. */
export const CREST_ROLES: readonly [readonly number[], readonly number[]] = [
  [ROLE.HUNTER],
  [ROLE.MARINE],
];

/** Half a statue's width on its plinth. */
export const STATUE = 0.92;

/** The banners' cloth, red's and blue's. */
export const CLOTHS = [
  [0.8, 0.08, 0.06],
  [0.05, 0.12, 0.5],
];

/** How far along the drum from the door's middle each banner hangs, and how far off the drum. */
export const [ASIDE, OFF] = [5.5, 0.25];

/** A banner's top over the ground, its width, and its height to the tip of its foot. */
export const BANNER = { top: 4.6, width: 2, height: 3.6 };

// --- corridor.ts ---

/** A bay's length, the frames' thickness along the tube, how far they stand in, their cut corner. */
export const [BAY, THICK, IN, CUT] = [3.5, 0.3, 0.18, 0.7];

/** The corridor's lit slots, and what a halo fades to at its rim (props.ts too). */
export const SLOT = [1, 1, 1];

export const DUSK = [0.035, 0.037, 0.045];

// --- gangway.ts ---

/** Bare steel (the gangway, the statues, the dome), the treads and the gangway's lights. */
export const [STEEL, TREAD, LED] = [
  [0.6, 0.62, 0.66],
  [0.44, 0.46, 0.5],
  [0.75, 0.85, 1],
];

/** How thick a stringer is, how far it stands over the line and under it, the rails over the nosings. */
export const [SIDE, OVER, UNDER, HAND, MID] = [0.08, 0.55, 0.32, 1.06, 0.56];

// --- samples.ts ---

/** Rock tones: basalt, regolith, anorthosite, a rusty breccia. */
export const STONES = [
  [0.2, 0.2, 0.22],
  [0.48, 0.47, 0.46],
  [0.78, 0.77, 0.74],
  [0.42, 0.3, 0.22],
];

export const SAMPLE_GLASS = [0.62, 0.7, 0.74];

// --- dais.ts ---

/** Sides round a circle. */
export const DAIS_SIDES = 32;

// --- props.ts ---

/** Panels on the hall's short walls, where no window is: both sides of each alcove, the door's way in, behind the console. */
export const PANELS = [
  [-1, 96.2, 242.65, 98.6, 242.7, 1, 2.3, 3],
  [-1, 96.2, 229.3, 98.6, 229.35, 1, 2.3, 1],
  [-1, 61.4, 242.65, 63.8, 242.7, 1, 2.3, 3],
  [-1, 61.4, 229.3, 63.8, 229.35, 1, 2.3, 1],
  [-1, 73.3, 252.4, 73.35, 255.4, 4.3, 5.5, 0],
  [-1, 86.65, 252.4, 86.7, 255.4, 4.3, 5.5, 2],
  [-1, 73.3, 216.6, 73.35, 219.6, 1, 2.3, 0],
  [-1, 86.65, 216.6, 86.7, 219.6, 1, 2.3, 2],
];

// --- moonhull.ts ---

/** How high the beacon of the dome's aerial is. */
export const TIP = 25.4;

/** How far a pane's normal leans out toward its rim: the glass looks domed, and the mirror in it moves. */
export const BULGE = 0.8;

/** Seams and ribs, dark fittings, bare metal, then the glows. */
export const SEAM = [0.4, 0.42, 0.46];

export const SPINE = [0.27, 0.29, 0.33];

/** The dome's dark fittings, then the glows of its lamps and lights (STEEL above is its bare metal). */
export const [HULL_IRON, WARM, COOL, HULL_AMBER, HULL_RED, HULL_GREEN] = [
  [0.16, 0.17, 0.2],
  [1, 0.8, 0.45],
  [0.7, 0.9, 1],
  [1, 0.6, 0.2],
  [1, 0.12, 0.08],
  [0.35, 1, 0.5],
];

// --- drawn.ts: strokes in the base's surfaces ---
//
// The user, 2026-12-19 (Highline's hand-drawn detail, #937, carried to Tranquility after a
// painted-comic reference): the base's metal panels (TEX.HULL: the tubes' walls, the floors and
// roofs; TEX.CONCRETE as the moon draws it: the modules' walls, the hall's floor) get inked seams,
// rivet rows along them, a few scratches and dents, chips at the panels' corners and a painted
// stripe over each floor seam. The user agreed to keep them ("the user, 2026-12-19: keep them"),
// for the outer panels; the walls inside (TEX.WALL) stay a uniform coat. Colour only (never the
// height in alpha), drawn on the moon's own copy of the shared layers, so no other map changes.
// Texels: the shared layers hold 128 over a 2 m tile (render/constants.ts TILE), 64 a metre.

/** The panels' seams: about 4 cm wide (two or three screen pixels 5 m off; 2.2 texels drew next to nothing once mipmapped), swaying by under a texel over a wave of some 40 texels, lifting off now and then. */
export const MOON_SEAM: Pen = { width: 2.6, weight: 0.45, wobble: 0.8, wave: 40, gap: 0.12 };
/** A scratch: a texel wide, a little wavy, never lifting. A dent's rim is drawn with it too. */
export const MOON_SCRATCH: Pen = { width: 1.1, weight: 0.4, wobble: 0.35, wave: 10, gap: 0 };
/** How far each surface mixes toward the ink where its strokes are full: the hull's and the panels' seams and rivets, the scratches, the dents' rims, the chips. */
export const MOON_INK = { hull: 0.75, panel: 0.72, scratch: 0.4, dent: 0.45, chip: 0.6 };
/** How much of the surface's own colour (scaled by SHADE) the ink takes: brown, tinted by what it is drawn on. */
export const [INK_TINT, INK_SHADE] = [0.3, 0.35];
/** Rivets: a row each side of a seam, this far off it, this far apart, this radius (metres): the hull's panels, then the modules' (sparser). */
export const HULL_RIVETS = [0.06, 0.2, 0.018];
export const PANEL_RIVETS = [0.06, 0.3, 0.018];
/** A 2 m tile's scratches (each 12 to 30 texels long) and dents (an arc of 4 to 7 texels' radius), and the share of the panels' corners chipped. */
export const [SCRATCHES, DENTS, CORNER_CHIPS] = [3, 1, 0.4];
/** The hull's painted stripe over its floor seam: its foot and top in metres up the tile, its edges' sway (metres, over 8 waves a tile), and its paint's scale of the hull's colour (a muted safety orange: on the floors, which wear the hull too, it runs as a guide line every 2 m, so it stays pale). */
export const STRIPE = [0.05, 0.13];
export const STRIPE_SWAY = 0.006;
export const STRIPE_RGB = [1, 0.74, 0.52];
