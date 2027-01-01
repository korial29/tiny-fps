// The Dreadnought's yard in numbers (docs/DREADNOUGHT.md, "The yard"; the user, 2026-12-25: his fight
// takes place in a closed part of Highline, so that the capital keeps its identity): the plaza in the
// middle of the roofs, levelled and walled in by the Terrans. Metres, y up, Highline's own frame: the
// Spine at low x, the Lowline at high x, blue's half at low z. Red comes in at high z and faces -z.
import { BASE } from '../highline/constants';

type Vec3 = [number, number, number];
type Quad = readonly [x0: number, z0: number, x1: number, z1: number];

/** The floor inside the walls (their inner faces) and its height, the plaza's. */
export const FLOOR: Quad = [26.5, 100, 68, 139.5];
export const DECK = 15;

/** What of the hand-made map goes: the boxes whose middle is in it (the dais and its canopy, crates, blue's Midtown roof, ledges); the plaza itself, whose top is DECK, stays. */
export const CLEARED: Quad = [24, 78, 70, 142];

/** What fills the plaza's edges up to Midtown's faces and over the lower terrace: x0, z0, x1, z1 and the bottom. */
export const FILL: readonly (readonly [...Quad, number])[] = [
  [26, 100, 70, 106, BASE],
  [26, 134, 70, 140, BASE],
  [62, 106, 70, 134, 14.5],
];

/**
 * The hangar it came out of, in the place of blue's Midtown roof: its front is at FLOOR's low z. The
 * bay's opening along x, its lintel and its back; the towers either side and the lower shoulders.
 */
export const HANGAR = {
  ...{ back: 82, bay: [40.5, 53.5], inner: 89, lintel: 24, top: 27.5 },
  ...{ towers: [35.5, 58.5], shoulder: 20.5 },
} as const;
/** The blast barrier raised across the bay's mouth: its thickness and its top. */
export const BARRIER = { thick: 0.7, top: 17.3 } as const;

/** The parapets on the open sides (the city is seen over them): their thickness and top; the walls' tops at Midtown's face and at the Spine's. */
export const WALLS = { parapet: [0.8, 16.4], south: 20.4, spine: 18.5 } as const;

/** The corners cut aslant, so that none holds a body: how far along each wall, in how many steps. */
export const CUT = { by: 4, steps: 6, top: 19.4 } as const;

/** The covers, x0, z0, x1, z1 and how far each stands over the floor: concrete blast walls, containers, stacks of ammunition crates, air-conditioning plant. */
export const BLASTS: readonly (readonly [...Quad, number])[] = [
  [32.4, 107.2, 36, 108.2, 3.2],
  [58.6, 131.4, 62.2, 132.4, 3.2],
];
export const CONTAINERS: readonly (readonly [...Quad, number])[] = [
  [31.6, 117.9, 34, 122.9, 2.9],
  [60, 116.9, 62.4, 121.9, 2.9],
];
export const STACKS: readonly (readonly [...Quad, number])[] = [
  [38.3, 112.6, 41, 115, 3],
  [53.5, 124.9, 56.2, 127.3, 3],
];
export const PLANTS: readonly (readonly [...Quad, number])[] = [
  [57.5, 106.3, 61, 109.3, 3],
  [33.5, 130.2, 37, 133.2, 3],
];
export const COVERS = [...BLASTS, ...CONTAINERS, ...STACKS, ...PLANTS];

/** Where it stands as the fight starts, out of its bay, and where red does: 27 m apart, the way between them clear. */
export const DREAD_AT: readonly [x: number, z: number] = [47, 109.5];
export const RED_AT: readonly (readonly [x: number, z: number])[] = [
  [47, 136.8],
  [44, 137.2],
  [50, 137.2],
  [53, 136.8],
];

/** Where the guards it sends first wait for its order, either side of it, each with a clear way to red. */
export const GUARDS_AT: readonly (readonly [x: number, z: number])[] = [
  [42.8, 108],
  [51.2, 108],
  [43, 111],
  [51.4, 111],
];

/** Pick-ups, x and z: health and ammunition by turns behind the covers and along the walls. */
export const PACKS: readonly (readonly [number, number])[] = [
  [29.2, 121],
  [65.2, 118.5],
  [47, 102],
];
export const AMMO: readonly (readonly [number, number])[] = [
  [34, 104],
  [62, 135.4],
  [33, 136],
  [61, 103.4],
];
export const CELLS: readonly (readonly [number, number])[] = [
  [29.4, 111.5],
  [65.4, 129],
];

/** The paints of its scenery (client/yard/), slots of the shader's palette (WorldDef.tints): the Terrans' cobalt, warning yellow, gunmetal, olive, soot, and slabs pressed by its feet, freshly and some time ago. */
export const PAINTS: Readonly<
  Record<'cobalt' | 'hazard' | 'gun' | 'olive' | 'soot' | 'print' | 'worn', Vec3>
> = {
  cobalt: [0.07, 0.17, 0.62],
  hazard: [1, 0.62, 0.05],
  gun: [0.36, 0.4, 0.46],
  olive: [0.34, 0.39, 0.24],
  soot: [0.07, 0.075, 0.09],
  print: [0.3, 0.29, 0.28],
  worn: [0.5, 0.49, 0.47],
};
