// The shapes of an open tactics map (gen/open/): what a plan draws and what its raster holds, no
// setting's own (Highline's are in highline/). No DOM, no Node API.
import type { Site } from '../../tactics/buildings/site/place';
import type { Remains } from '../../seraph/constants';
import type { Spawn, WorldDef } from '../../world';
import type { Draw } from '../random';

export type Vec3 = [number, number, number];
/** A footprint: x0, z0 to x1, z1, whole metres. */
export type Rect = [x0: number, z0: number, x1: number, z1: number];
/** The way a ramp climbs. */
export type Way = 'x+' | 'x-' | 'z+' | 'z-';

/** A slope from the ground up to the raised level: its footprint and the way it climbs. */
export interface Ramp {
  q: Rect;
  way: Way;
}

/** The plans (plan.ts, and a setting's own, `isles` seraph/plans.ts, `mare` moon/plans.ts, `bays` beach/plans.ts): how the lanes, the decks and the light wells lie. */
export type Kind =
  | 'boulevards'
  | 'crown'
  | 'diagonal'
  | 'canals'
  | 'courts'
  | 'isles'
  | 'mare'
  | 'bays';

/**
 * A plan before its raster, in metres from the map's middle, red's end at +z. Each list is written
 * for one side: the half turn about the middle gives the other's.
 */
export interface Shape {
  kind: Kind;
  /** Half the width and half the length. */
  hw: number;
  hl: number;
  /** Red's flag. */
  base: [x: number, z: number];
  /** The holes down to the street: light wells, canals, the outline's notches. */
  voids: Rect[];
  /** The raised decks (data.ts RAISE over the ground) and the ramps up to them. */
  decks: Rect[];
  ramps: Ramp[];
  /** Rocks that stand up out of the voids, over a head: they cut the long views there and nobody reaches them (clumps of the kind STACK). */
  stacks?: Rect[];
  /** Ground drawn as a bridge, nothing under it. */
  bridges: Rect[];
  /** Ground drawn as an avenue, and as a plaza. */
  avenues: Rect[];
  plazas: Rect[];
  /** Point A's middle, on red's half; C is its half turn. */
  a: [x: number, z: number];
}

/** The kind of the clumps that stand in the voids (Shape.stacks). */
export const STACK = 'stack';

/** What a cell of the raster is drawn as. */
export const SURF = { ROOF: 0, AVENUE: 1, PLAZA: 2, DECK: 3, BRIDGE: 4, GARDEN: 5 } as const;
/** What stands on a cell: nothing, a parapet, a control building, a clump of cover low or over a head. */
export const SOLID = { FREE: 0, WALL: 1, SITE: 2, LOW: 3, TALL: 4 } as const;

/** The map as cells of a metre, x first (cell x + z * w). */
export interface Raster {
  w: number;
  l: number;
  /** Metres over the ground level; NaN where there is no floor. */
  h: Float32Array;
  surf: Uint8Array;
  solid: Uint8Array;
  /** Cells no clump may take: the bases, the landing zones, the ramps' mouths. */
  kept: Uint8Array;
  /** Cells of a ramp. */
  sloped: Uint8Array;
}

/** A clump of cover: its setting's kind (highline/clumps.ts), its footprint and whether it hides a head. */
export interface Clump {
  k: string;
  q: Rect;
  /** Metres of the floor it stands on over the ground level. */
  h: number;
  tall: boolean;
}

/** A plan laid on its raster, in the map's own metres (x 0 to w, z 0 to l). */
export interface Laid {
  kind: Kind;
  w: number;
  l: number;
  /** The flags, red then blue, and points A, B, C. */
  bases: [x: number, z: number][];
  points: [x: number, z: number][];
  ramps: Ramp[];
  raster: Raster;
  clumps: Clump[];
  /** The buildings' quarter turns, A, B, C. */
  turns: [number, number, number];
  /** Metres of the raised level over the ground; 0 on a flat plan. */
  raise: number;
}

/** A kind of clump a setting offers: its size along x and z, whether it hides a head, its weight in the draw. */
export interface ClumpKind {
  k: string;
  size: [number, number];
  tall: boolean;
  weight: number;
}

/** A plan before what every plan shares: the flags' plazas and the cut corners (plan.ts planOf()). */
export type Plan = (d: Draw, hw: number, hl: number) => Omit<Shape, 'kind' | 'hw' | 'hl'>;

/** A setting: the clumps it offers, the plans it draws besides every setting's (plan.ts) and what turns a laid plan into its map. */
export interface Setting {
  clumps: readonly ClumpKind[];
  /** Metres between two clumps, CLUMP_GAP's when unset. */
  gap?: number;
  plans?: Partial<Record<Kind, Plan>>;
  /** What the setting makes of a drawn plan before it is laid: the moon's round openings (moon/plans.ts). */
  carve?(d: Draw, s: Shape): Shape;
  /** Clumps with a place of their own, stood before the others are strewn: Landfall's groves at its edges (beach/clumps.ts). */
  sow?(d: Draw, plan: Laid): void;
  build(plan: Laid, d: Draw): WorldDef;
}

/**
 * A side's motor pool, near its landing zone: where its jeeps and its planes park, level, facing the
 * enemy (the user, 2026-12-22). The tactics' definition alone makes them its rovers' and ships' places
 * (tactics/buildings/site/brushes.ts tacticsFor()), empty until a side buys one (tactics/vehicles/).
 */
export interface MotorPool {
  cars: [Spawn, Spawn];
  planes: [Spawn, Spawn];
}

/** What an open map carries for its drawing and its match (WorldDef.open). */
export interface OpenDef {
  kind: Kind;
  /** Where its three buildings stand, by its plan (tactics/buildings/site/brushes.ts tacticsFor()). */
  site: Site;
  /** The ground level's height, and the raised one's over it (0: flat). */
  ground: number;
  raise: number;
  /** The height of the water drawn in its openings and round it, Landfall's: nobody reaches it. */
  water?: number;
  ramps: Ramp[];
  clumps: Clump[];
  /** Red's motor pool, then blue's. */
  pools: [MotorPool, MotorPool];
  /**
   * Its floors as they are drawn, by surface (SURF), a top and a tint each: its first `slabs`
   * brushes are the same floors in the few boxes the bodies stand on, which are not drawn.
   */
  floors: Floor[];
  slabs: number;
  /** The edges of its floors, a parapet on each. */
  walls: Wall[];
  /** The tints its drawn parts take, among its brushes' own: its parapets', its containers', its decks' and ramps', its
   * walls'. */
  tints: { trim: Vec3; paint: Vec3; deck: Vec3; wall: Vec3 };
  /** Seraphfall's: its palette's tints of the stone, the rock and the lava (seraph/constants.ts Remains.tint). */
  hues?: Remains['tint'];
  /** Flat paint on the floor (marks.ts). */
  marks: Mark[];
}
/** A run of a floor's edge: the axis it faces along, 1 toward +, its place on it, from and to across it, the floor's height over the ground. */
export interface Wall {
  axis: 0 | 2;
  up: 0 | 1;
  at: number;
  from: number;
  to: number;
  h: number;
  /** Of a bridge: nothing under it. */
  bridge: boolean;
  /** On a ramp: collided only, the client draws it along the slope. */
  slope: boolean;
  /** Over the street, not over the ground beside a deck. */
  deep: boolean;
}
/** A drawn floor: its footprint, its height over the ground, its top's texture (TEX) and its tint. */
export interface Floor {
  q: Rect;
  h: number;
  top: number;
  tint: Vec3;
  /** Its surface (SURF), where the setting's drawing asks for it. */
  surf?: number;
}
export interface Mark {
  q: Rect;
  h: number;
  /** What it says: a lane's edge, its dashes, a plaza's inlay. */
  k: 'edge' | 'dash' | 'inlay';
}
