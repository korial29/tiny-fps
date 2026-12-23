// The drawing of Landfall's open tactics maps in numbers (the shared gen/open/beach/, the user,
// 2026-12-22): the clearing's sand and grass, its banks, the coast and the jungle round it, the Maya
// stone, the bridges' wood, the camp's gear. Metres and linear RGB unless said.
import type { Vec3 } from '../../mesh';
import type { Ring } from '../../open/rings';

// --- ground.ts ---

/** The sand's tiles on the level ground. */
export const GROUND_TILE = 2.5;
/** The sand's patches, paler and darker; a trodden way's colour over the sand, a share of the litter's; how dark the bed under the water. */
export const SAND_TONE = { mean: 0.92, patch: 0.16, way: 0.82, litter: 0.3, bed: 0.9 };
/** The grass: how wide it runs in from the jungle's edge, how thick there, on a garden, and where a stray patch starts (of a noise). */
export const GRASS = { edge: 8, thick: 0.85, garden: 1, stray: [0.62, 0.8] };
/** A bank of sand along an outline: out from the wall's face, up over the ground. The wall is a metre high (gen/open/walls.ts); a boot stops short of its face, so nothing rises before it. */
export const BANK: [out: number, up: number][] = [
  [-0.5, -0.04],
  [0, 0.05],
  [0.26, 0.62],
  [0.66, 1.06],
  [1.15, 1.02],
  [1.9, 0.42],
  [2.8, -0.75],
  [3.5, -1.9],
  [4.6, -4.2],
];
/** The sand under a kerb's foot, out from the wall's face: from under the ground to under the stones. */
export const APRON = [-1.4, 0.4];
/** What its points stray by, out and up. */
export const STRAY = { out: 0.14, up: 0.14 };
/** How far the search for the wall's face goes either side of the softened outline. */
export const SEEK = 1.7;
/** A water's bed off the bank: how fast it falls, how deep it goes. */
export const BED = { run: 3.8, deep: 3.6 };
/** The sea's side: the waterline past the map's edge and how far it wanders; the strand's width; the bed's fall a metre out, down to its floor; where the jungle's side starts past the waterline, over how many metres, and how ragged. */
export const COAST = {
  off: 15,
  wander: 9,
  strand: 13,
  fall: 0.1,
  floor: -26,
  land: [14, 24],
  fray: 22,
};
/** The jungle's floor: its swells; where its hills start past the site, how wide the first rise, how high; the far ones. */
export const HILLS = { swell: 0.5, from: 12, near: [24, 4.5], far: [320, 46], lump: 1.8 };
/** Where the jungle's crowns close over the ground, metres past the site. */
export const CLOSED = 9;
/** The tiles past the site, near to far. */
export const RINGS: Ring[] = [
  [20, 2.5],
  [116, 6],
  [560, 24],
  [1240, 85],
];

// --- stone.ts ---

/** The limestone's shades: a square's slabs, a platform's, a kerb's, a wall's face, and its moss (0 to 1). */
export const SLAB = { side: 4.4, plaza: 0.92, deck: 1.02, spread: 0.05, moss: [0.02, 0.34] };
export const KERB = { thick: 0.85, foot: -2.6, high: [0.94, 1.12], bevel: 0.09, gap: 0.05 };
export const GUARD = { pitch: 2.2, bevel: 0.08, high: [0.94, 1.04] };
export const RIM = { out: 0.14, high: 0.3 };
/** The stones that line a trodden way: one every so many metres, half its side, its height: no more than a step over the sand. */
export const LINING = { every: 4.2, half: 0.24, high: 0.05 };

// --- bridge.ts ---

export const RAIL = { pitch: 2.5, post: 0.13, log: 0.13, pile: 5 };
/** The stone piers a bridge's ends lie on: how long along the way, how far out past its side, their height over the planks. */
export const PIER = { long: 1.5, out: 1.9, high: 1.2 };
export const TIMBER: Vec3 = [0.34, 0.24, 0.15];

// --- pads and marks ---

export const PADS = {
  ground: [0.3, 0.28, 0.24] as Vec3,
  line: [0.85, 0.84, 0.78] as Vec3,
  edge: [0.85, 0.45, 0.12] as Vec3,
  bay: [0.85, 0.45, 0.12] as Vec3,
  lamp: [1.5, 1.1, 0.5] as Vec3,
};

// --- clumps.ts ---

export const [WOOD, PALE_WOOD, THATCH, ROPE]: Vec3[] = [
  [0.3, 0.2, 0.12],
  [0.5, 0.37, 0.23],
  [0.6, 0.47, 0.25],
  [0.55, 0.46, 0.32],
];
/** The canoe's paint. */
export const [CORAL, JADE]: Vec3[] = [
  [0.7, 0.2, 0.1],
  [0.08, 0.42, 0.36],
];

// --- grove.ts ---

/**
 * The jungle round the clearing: palms tried, kept, metres between two, how far out from the map's
 * edge they stand (their crowns clear of the open ground), and their size. The stand-ins of its bushes.
 */
export const PALMS = { tries: 1500, most: 230, apart: 3.4, from: 5, to: 40, size: [0.75, 1] };
export const BUSHES = { tries: 640, from: 2.6, to: 13, big: 0.4 };
/** The share of the outline's points with a fern on the jungle's side, with a tuft of marram on the sea's. */
export const EDGES = { fern: 0.34, marram: 0.35 };
/** The colour at the foot of a bush on the grass, so that it rises out of it with no hem of sand. */
export const FOOT: Vec3 = [0.12, 0.22, 0.06];
/**
 * The jungle's crowns, seen from over them: tried, how far out from the map's edge, half their width and
 * how much wider a metre out, their height for it, the share of the two at which they stand apart;
 * within how many metres they are finely made, with how many leaves; their colours from the skirt up.
 */
export const CROWNS = {
  tries: 9000,
  from: 7,
  to: 110,
  half: [2.1, 3.4],
  grow: 0.026,
  tall: [0.95, 1.4],
  apart: 0.7,
  near: 26,
  leaves: 16,
  skirt: [0.03, 0.075, 0.02] as Vec3,
  mid: [0.1, 0.22, 0.045] as Vec3,
  top: [0.2, 0.37, 0.08] as Vec3,
};
