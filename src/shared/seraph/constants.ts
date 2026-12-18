// Seraphfall's shared constants and types (docs/SERAPH.md), imported by every piece of the map.
import { TEAM_TINT } from '../map';
import { TEX } from '../types';

export type Vec3 = [number, number, number];

/** The key of the map in MAPS, Rules.map and the menus. */
export const KEY = 'seraphfall';

/** The seraph's wingspan is 200 m along z: a point at z has its twin at ZED - z. */
export const ZED = 200;
export const MID = ZED / 2;
export const [RED, BLUE] = TEAM_TINT;
export const { METAL, STEEL, PAINT, WOOD, STONE, GRATE } = TEX;

/** Ambient tints of the drawn pieces: bone, feather, the chains' iron, the halo's gold, the ichor. */
export const BONE: Vec3 = [0.92, 0.88, 0.78];
export const PLUME: Vec3 = [0.86, 0.9, 1];
export const IRON: Vec3 = [0.3, 0.27, 0.26];
export const GOLD: Vec3 = [1, 0.78, 0.3];
export const ICHOR: Vec3 = [0.55, 0.95, 1];

/**
 * What a box of the layout is, for the client's sculptor (LAYOUT, level.ts): each kind is drawn by
 * one mesh family over ghost brushes. A drawn mesh stays within SKIN of every face a runner
 * touches, so what is seen is what is run on.
 */
export type Kind =
  | 'feather' // a primary or covert of a wing: a long slab, walked on top, run along its flanks
  | 'bone' // the wing's arm, the collarbone and the shoulder
  | 'rib' // an arch of the chest: a wall across the spine, run along
  | 'limb' // a stretch of the arm or of the spar that hold the wing's feathers, walked along its top
  | 'vertebra' // a step of the spine's stair, up to the heart
  | 'link' // a link of a chain, under the body
  | 'stair' // a step of the chains' stair, under the wing
  | 'sinew' // a step of the heart's stair, up to the sternum
  | 'halo' // an arc of the broken ring over the head
  | 'sword' // the blade through the chest and its guard, under the body
  | 'heart' // the basin of ichor and its rim
  | 'perch' // a camp's platform at a wing tip
  | 'crust' // Hell's floor of basalt under a wing, walked on (hell.ts)
  | 'crag' // a step of a stair hewn in Hell's rock, from the crust up to the Chains
  | 'islet' // the flat top of a rock floating between Hell and the body
  | 'ruin' // a broken wall section or fallen block of the Gothic sanctuary round a camp (ruins.ts)
  | 'terrace'; // a balcony or a buttress pier of the sanctuary's masonry beside a generated lane's stone (gen/seraph/terraces.ts)

/** How far a drawn mesh may stand off the face of its ghost brush where a runner touches it, metres. */
export const SKIN = 0.15;

export interface Piece {
  kind: Kind;
  min: Vec3;
  max: Vec3;
  /** The axis the piece runs along, for the meshes that have a length (feathers, ribs, links). */
  along?: 'x' | 'z';
  /** For a stair's step: the way down along that axis. */
  down?: 1 | -1;
}

/**
 * A generated Seraphfall (gen/seraph/) as its sculpture draws it, in place of the hand-made body
 * (client/seraph/index.ts): every piece, both halves and the centre line; the points its floors
 * hang from Heaven by; the broken ring over the back (its centre and radius).
 */
export interface Remains {
  pieces: Piece[];
  chains: Vec3[];
  ring: { at: Vec3; r: number };
  /** What is left of the angel, drawn only, red's (the client mirrors them): by kind, where, and which edge of the map it lies toward. */
  bodies: Body[];
  /** The nave's chain curtains, both teams': each box drawn as strands of chain hung from a rail (client/seraph/remains.ts). */
  curtains: Piece[];
  /** The sword's guard, drawn as a cross-guard (client/seraph/remains.ts) over its walked box. */
  guard?: Piece;
  /** The palette's tints of bone and stone, of Hell's rock and of the lava (1 keeps the hand-made colour). */
  tint: { bone: Vec3; rock: Vec3; lava: Vec3 };
}

/** A body a generated map shows in the void beside its lanes (client/seraph/remains.ts). */
export interface Body {
  kind: 'ribs' | 'wing' | 'spine' | 'heart';
  at: Vec3;
  side: 1 | -1;
}
