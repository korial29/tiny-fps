import type { World, WorldDef } from '../../shared/world';
import { lagoon, shore } from '../landfall/shore';
import { plumes } from '../landfall/smoke';
import type { Vec3 } from '../mesh';
import { trees } from '../city/skyline';
import { street } from '../city/street';
import { city, level } from './level';
import { drive } from '../tasks';
import { vision, zones } from '../vision';
import type { Look } from '../rover/draw';
import type { Instances } from '../instances/types';
import type { Detail, DetailLayout, DrawnDetail } from './detail/detail';
import type { FlatMaterial } from './detail/flat';
import type { FlatPieces } from './shader/flat';
import type { Programs } from './programs';
import type { CityGlsl } from './shader/variants';

import { FOG_CLIMB, FOG_FAR, FOG_LAYER, FOG_RISE, HAZE } from './constants';

/**
 * What the daylight of a world lights its surfaces with, linear RGB, as the shader's H uniform:
 * the ambient from the sky above, from the sides and bounced up from below, then the sky's zenith
 * and horizon colours. The ambient is the sky's own colour, washed toward white so a shadow is
 * blue-grey and not blue, and dimmer on the sides and below.
 */
export const daylight = ({ sky: [zenith, horizon] }: WorldDef): Vec3[] => [
  zenith.map(v => (v * 0.45 + 0.55) * 0.74) as Vec3,
  horizon.map(v => (v * 0.7 + 0.3) * 0.58) as Vec3,
  horizon.map((v, i) => v * [1, 0.92, 0.8][i] * 0.34) as Vec3,
  zenith,
  horizon,
];

/**
 * The city's brushes as they are drawn, `base` at every distance and `detail`, handed to the detail
 * module (render/detail/), the fine pieces drawn near the eye only and the small parts drawn with
 * the simple program: Highline's (highline/town.ts), which its chunk brings (Decor.city). Without
 * it, the map's brushes and the skyline's, plain.
 */
export const townOf = (
  world: World,
  d: Decor = BARE,
): { base: number[]; detail: Detail | undefined } =>
  d.city ? d.city.town(world) : { base: level(city(world)), detail: undefined };

/** The city as it is drawn up close (townOf()): what is drawn at every distance, then the fine detail. */
export const town = (world: World, d = BARE): number[] => {
  const { base, detail } = townOf(world, d);
  return detail
    ? [
        ...base,
        ...detail.near,
        ...detail.bare,
        ...detail.flat.base,
        ...detail.flat.near,
        ...detail.flat.bare,
      ]
    : base;
};

/**
 * A map's own scenery, loaded with its chunk before the renderer is made (decor()): its ground drawn
 * once, and on the moon the Earth (`sky`, the ground's last vertices) and where it stands.
 */
/** A map's own scenery: its land, its sky, the Earth's place, glass drawn blended after the rest (Landfall's canopy), and its rocks' GLSL. */
/** Metres a tile of Decor.grass spans: the runs it is culled by. */
export const GRASS_TILE = 16;
/** Metres from the eye within which a tile of Decor.grass is drawn. */
export const GRASS_REACH = 20;
/** Metres from the eye within which a tile of its far shapes (Decor.grassFar) is drawn. */
export const GRASS_FAR = 60;

/** Metres from the eye within which a palm is drawn finely (and casts a shadow); cheaply past it (instances/cull.ts). */
export const GROVE_NEAR = 20;
/** Metres past which no palm is drawn: the far end of the beach, the hills behind standing for the forest there. */
export const GROVE_FAR = 100;

export type Decor = {
  land: number[];
  sky: number[];
  heavens?: Vec3;
  glass?: number[];
  /** GLSL for the map's rocks (TEX.ROCK) under BEACH, spliced in by fragOf(): Landfall's granite, which its chunk brings. */
  rock?: string;
  /** GLSL for the map's own materials, spliced in before main() by fragOf(): Seraphfall's bone, iron, feathers (seraph/glsl.ts), which its chunk brings. */
  matter?: string;
  /** What is drawn see-through, nearest surface only and casting no shadow: the feathers of Seraphfall nobody stands on. */
  veil?: number[];
  /** The grain those materials read (Gr): a cube of RGBA texels, GRAIN a side (seraph/grain.ts). */
  grain?: Uint8Array;
  /** GLSL for the map's indoor windows under MOON, spliced in by fragOf(): Tranquility's traced reflections, which its chunk brings. */
  glaze?: string;
  /** How the map's rovers look, if not as the moon's: Landfall's buggy, which its chunk brings. */
  car?: Look;
  /**
   * Fine detail drawn only near the eye and casting no shadow (Landfall's ferns, fronds and
   * flowers), its triangles in tiles of GRASS_TILE metres so that a run of them is a tile.
   */
  grass?: number[];
  /**
   * How many of Decor.grass's first vertices are the plants' far shapes, a few triangles each, in
   * tiles of their own: drawn from where the fine ones thin out (GRASS_REACH) to GRASS_FAR, so the undergrowth does not end at 20 m.
   */
  grassFar?: number;
  /** What is drawn by instance (instances/): Landfall's palms, a few variants drawn finely near the eye and cheaply far from it. */
  instances?: Instances;
  /** GLSL of VERT's instance mode (instances/glsl.ts //INSTANCE), which its chunk brings: Landfall's palms. */
  instanced?: string;
  /** The palms' own fragment shader (palms/leaves.ts), which its chunk brings: Decor.forest goes at its //FOREST. */
  leaves?: string;
  /** GLSL of FADE's pixel (//FADE), which its chunk brings: Landfall's ferns cut to blades. */
  fade?: string;
  /** GLSL for the forest's own layers under BEACH, spliced in by fragOf(): Landfall's burnt earth, which its chunk brings. */
  forest?: string;
  /** Highline's city (highline.ts), which its chunk brings: the map's look as it is drawn and its own surfaces. */
  city?: City;
  /** Fires drawn only, with the map's (smoke.ts plumes()): Landfall's among its burnt trees, which its chunk brings. */
  blazes?: number[][];
};
/** What Highline's chunk brings to a map drawn as the city (townly()): see highline.ts. */
export interface City {
  /** The city's vertices as they are drawn, and the fine detail apart (townOf()). */
  town: (world: World) => { base: number[]; detail: Detail | undefined };
  /** Makes the next layer of the surfaces: true while there are more (a step of tasks.ts stepwise()). */
  surfacing: () => boolean;
  /** Uploads the surfaces to the texture unit 3 as an array (their uniform Ha), anisotropic as the GPU allows if `aniso`; unit 0 is active again after. */
  upload: (
    gl: WebGL2RenderingContext,
    uni: Programs['uni'],
    aniso: EXT_texture_filter_anisotropic | null,
  ) => void;
  /** The simple program's fragment source for the detail's material (render/detail/flat.ts flatSource()). */
  flat: (p: FlatPieces, k: FlatMaterial, sight: boolean, mirror: boolean) => string;
  /** The fine detail laid out to be drawn (render/detail/detail.ts layDetail()), and drawn (createDetail()). */
  lay: (d: Detail) => { v: number[]; at: DetailLayout };
  detail: (
    gl: WebGL2RenderingContext,
    v: number[],
    from: number,
    at: DetailLayout,
    P: Pick<Programs, 'flat' | 'land' | 'use'>,
  ) => DrawnDetail;
  /** The shader's code for them (CITY). */
  glsl: CityGlsl;
}

/** No scenery: a map drawn as the city (townly()) then has its brushes and the skyline's, plain, without Highline's look (City). */
export const BARE: Decor = { land: [], sky: [] };

/** The scenery of each map already loaded: it is the same each time the map is played. */
export const decors = new Map<WorldDef, Decor>();

/**
 * The scenery of the map `def`, a promise of it unless it was loaded before: from Tranquility's,
 * Landfall's, Seraphfall's or, for a map drawn as the city (Highline), Highline's chunk.
 */
export const decor = (def: WorldDef): Decor | Promise<Decor> => {
  const had = decors.get(def);
  if (had) {
    return had;
  }
  const keep = (d: Decor) => (decors.set(def, d), d);
  return (
    def.scenery === 'moon'
      ? import('../tranquility').then(m => drive(m.default(def)))
      : def.scenery === 'seraph'
        ? import('../seraphfall').then(m => drive(m.default()))
        : def.scenery === 'beach'
          ? import('../landfall').then(m => drive(m.default(def)))
          : import('../highline').then(m => m.default())
  ).then(keep);
};

/**
 * A map's vertices drawn once (scenery()), and where its small detail lies among them, the last of
 * them (render/detail/): undefined on a map that hands none.
 */
export interface Scenery {
  v: number[];
  detail?: DetailLayout;
}

/**
 * All the map's vertices, drawn once: the city (on the moon and the beach, `d` instead), the
 * brushes, the street under them, the parks' trees, the runner's red and the team zones; last
 * Highline's small detail (townOf()), laid out by the detail module, which draws it by distance.
 */
export const sceneryOf = (world: World, d = BARE): Scenery => {
  const { scenery: kind } = world.def;
  if (kind === 'moon' || kind === 'beach' || kind === 'seraph') {
    return { v: land(world, d) };
  }
  const t = townOf(world, d);
  const v = [
    ...t.base,
    ...street(world.def),
    ...trees(world.def),
    ...vision(world.def),
    ...zones(world.def),
  ];
  if (!t.detail) {
    return { v };
  }
  const laid = d.city!.lay(t.detail);
  return { v: v.concat(laid.v), detail: laid.at };
};

/** All the map's vertices, drawn once (sceneryOf()). */
export const scenery = (world: World, d = BARE): number[] => sceneryOf(world, d).v;

/** The vertices of a map with scenery of its own (`d`), drawn once: its brushes, `d`'s, the runner's red and the team zones. */
const land = (world: World, d: Decor): number[] =>
  world.def.scenery === 'moon'
    ? [...level(world), ...d.land, ...vision(world.def), ...zones(world.def), ...d.sky]
    : world.def.scenery === 'beach'
      ? [
          ...level(world),
          ...shore(world.def),
          ...d.land,
          ...vision(world.def),
          ...zones(world.def),
          ...(d.grass ?? []),
          ...(d.glass ?? []),
          ...plumes(world.def, d.blazes),
          ...lagoon(world.def),
        ]
      : // Seraphfall (docs/SERAPH.md): its brushes are ghosts, the angel drawn over them is its chunk's (seraph/).
        [...level(world), ...d.land, ...vision(world.def), ...zones(world.def), ...(d.veil ?? [])];

/** The height the fog layer is anchored at: the lowest top of the world, so that at a roof the layer is a few percent of the haze at most. */
export const fogRef = ({ brushes }: WorldDef) => Math.min(...brushes.map(b => b.max[1]));

/**
 * The fog's optical depth from `eye` to `p`, what the shader integrates: the haze plus the layer,
 * for a world whose fog density is `density` and whose layer sits at `ref`.
 */
export const fogDepth = (density: number, ref: number, eye: Vec3, p: Vec3) => {
  const x = Math.min(Math.max(FOG_RISE * (p[1] - eye[1]), -FOG_CLIMB), FOG_CLIMB);
  const climb = Math.abs(x) < 1e-3 ? 1 - x / 2 : (1 - Math.exp(-x)) / x;
  return (
    density *
    Math.min(Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]), FOG_FAR) *
    (1 + FOG_LAYER * Math.exp(FOG_RISE * (ref - eye[1])) * climb)
  );
};

/** The shader's fog uniform: the world's fog colour pulled toward its horizon by HAZE, and its density; none when the world has no fog. */
export const fogOf = ({ fog, sky }: WorldDef): [number, number, number, number] =>
  fog
    ? [...([0, 1, 2].map(i => fog[i] + (sky[1][i] - fog[i]) * HAZE) as Vec3), fog[3]]
    : [...sky[1], 0];
