import type { LaneState } from '../../shared/assault/lanes';
import type { LeaderScene } from '../assault/leader/figure';
import type { Pool } from '../../shared/infiltration/pools';
import type { WeakState } from '../../shared/weak/state';
import type { ServerText } from '../../shared/protocol/text';
import type { World, WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { level } from './level';
import type { Look } from '../rover/draw';
import type { Instances } from '../instances/types';
import type { Light } from './lights';
import type { Detail, DetailLayout, DrawnDetail } from './detail/detail';
import type { FlatMaterial } from './detail/flat';
import type { FlatPieces } from './shader/flat';
import type { Programs } from './programs';
import type { CityGlsl } from './shader/variants';
import type { Out } from '../verts';
import type { Pieces } from './store';
import type { CtfScene } from '../flag/flag';
import type { StationLook } from '../station/draw';
import type { SceneryShader } from './scenery/types';

import { FOG_CLIMB, FOG_FAR, FOG_LAYER, FOG_RISE, HAZE } from './constants';
import type { Dressing } from './detail/steps';
import type { WeatherMaker } from '../weather/types';
import type { Cells, SightOf } from './cells';
import type { Targets } from './types';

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
 * it, the map's brushes, plain.
 */
export const townOf = (
  world: World,
  d: Decor = BARE,
): { base: number[]; detail: Detail | undefined } =>
  d.city ? d.city.town(world) : { base: level(world), detail: undefined };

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

/** A pass of its own programs over the finished scene (Decor.lasers). */
export interface LaserPass {
  /** Makes what GL owns, on creation and on a restored context. */
  setup(): void;
  /**
   * Blends what there is over the frame: its view `vp` from `eye`, its `rays` (the camera's right and up to the frame's
   * borders, and ahead) at `now` (s), greyed in a `vision`. False when there is none: the program in use is still the caller's.
   */
  draw(vp: Float32Array, eye: Vec3, rays: number[], now: number, vision: boolean): boolean;
}

/** A hole in the rock that daylight falls through (Decor.wells). */
export interface Well {
  mouth: readonly [number, number, number];
  r: number;
  foot: number;
  top: number;
  lean: readonly [x: number, z: number];
}

/**
 * A beam of sun through a round window drawn on a solid wall: the window's middle, the axis of its way out (0 x, 2 z) and its radius,
 * the box its light stays in, where its middle lands, and how much of the window the sun reaches, 0 to 1.
 */
export interface Beam {
  at: Vec3;
  axis: 0 | 2;
  r: number;
  box: readonly [Vec3, Vec3];
  end: Vec3;
  share: number;
}

/**
 * A map's own scenery, loaded with its chunk before the renderer is made (decor()): its land, its
 * sky, the Earth's place, glass drawn blended after the rest (Landfall's canopy), and its GLSL.
 */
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
  /**
   * The strokes those materials read (Ik, 2026-12-19): a square tile of RGBA bytes, a weight of ink
   * a channel, mipmapped and repeating (seraph/drawn.ts: the ruins' joints, the iron's scratches and rust).
   */
  ink?: Uint8ClampedArray;
  /** GLSL for the map's indoor windows under MOON, spliced in by fragOf(): Tranquility's traced reflections, which its chunk brings. */
  glaze?: string;
  /** How the map's rovers look, if not as the moon's: Landfall's buggy, which its chunk brings. */
  car?: Look;
  /**
   * Fine detail drawn only near the eye and casting no shadow (Landfall's ferns, fronds and
   * flowers), its triangles in tiles of the grass layer's tile size (landfall/constants.ts GRASS_TILE) so that a run of them is a tile.
   */
  grass?: number[];
  /**
   * How many of Decor.grass's first vertices are the plants' far shapes, a few triangles each, in
   * tiles of their own: drawn from where the fine ones thin out (GRASS_REACH) to GRASS_FAR (landfall/constants.ts), so the undergrowth does not end at 20 m.
   */
  grassFar?: number;
  /**
   * How many of Decor.grass's first vertices, before the far shapes, stand in for them further
   * still (the landing's ferns seen from the barges): drawn from GRASS_FAR to DUNE_FAR (landfall/constants.ts).
   */
  grassDistant?: number;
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
  /** What dresses the map in steps by distance (render/detail/steps.ts laySteps()), which its chunk brings: the landing's trenches (beachhead/trench/). */
  dressing?: Dressing;
  /** Metres a run of the ground spans at most for the culling (cells.ts), CELL by default. */
  run?: number;
  /** How many of its first vertices, its sand's, cast no shadow anyone sees: none by default. For a map with no shadowed lamp. */
  lit?: number;
  /**
   * Where the sun's shadow map is read, on a map under rock (the caves): `casts` keeps the runs whose shadow falls there,
   * `seen` tells whether the view `m` from `eye` may show any of it; when not, the ground is left out of the map. For a
   * map with no shadowed lamp.
   */
  sunlit?: {
    casts: (runs: Cells) => Cells;
    seen: (m: Float32Array, eye: ArrayLike<number>) => boolean;
  };
  /**
   * Its holes in the rock that daylight falls through (the caves), each a cylinder leaning the sun's way: the middle and radius of its
   * mouth, the heights it shows between, how far it leans a metre up (x, z). Their beams show in the air (shafts/).
   */
  wells?: readonly Well[];
  /** Its beams of sun through windows (moonbase/sunbeams.ts), worked out when the light in the air is drawn. */
  beams?: (world: World) => readonly Beam[];
  /** What the map's own rock or walls hide of its runs (the caves, caves/sight/), whatever the frustum: nothing, by default. */
  sight?: SightOf;
  /** Fires drawn only, with the map's (smoke.ts plumes()): Landfall's among its burnt trees, which its chunk brings. */
  blazes?: number[][];
  /** The sand and the far island (landfall/shore.ts shore()), drawn before Decor.land, which its chunk brings: Landfall's. */
  sand?: number[];
  /** The sea (landfall/shore.ts lagoon()), drawn last and blended, which its chunk brings: Landfall's lagoon. */
  sea?: number[];
  /** The smoke and fires, the map's and Decor.blazes (landfall/smoke.ts plumes()), drawn blended, which its chunk brings: Landfall's. */
  smoke?: number[];
  /** Seraphfall's embers and feathers drawn each frame (seraph-sky/motes.ts createMotes()), which its chunk brings. */
  /**
   * The drawer of a city's traffic (city/traffic.ts traffic()), which Highline's chunk brings: the
   * cars in view at the time `t`, as pieces of the store with `pieces`.
   */
  traffic?: (def: WorldDef) => (out: Out, eye: Vec3, fwd: Vec3, t: number, pieces?: Pieces) => void;
  /**
   * What the map brings to the scene's shaders (render/scenery/types.ts SceneryShader), which its
   * chunk brings: its defines, its GLSL at each place of frag.ts and its capabilities (a globe,
   * footprints, stars).
   */
  shader?: SceneryShader;
  /** The station's button and lamps drawn each frame (station/draw.ts), which the chunks of its maps bring: Tranquility's and Landfall's. */
  station?: StationLook;
  /**
   * The map's own copy of the shared layers (render/textures.ts), drawn over when its chunk loads
   * and uploaded instead of them: Tranquility's inked panels (moonbase/drawn.ts, 2026-12-19),
   * Landfall's inked metal and wood (landfall/drawn.ts, 2026-12-19).
   */
  layers?: Uint8ClampedArray;
  /**
   * The map's own lamps lit near `eye`, asked each frame (the night fort's, fort/lamps.ts): lights of
   * render/lights.ts, after the frame's own and within the same MAX_LIGHTS.
   */
  lamps?: (eye: Vec3) => readonly Light[];
  /** How many of its boxes the glass and the steel mirror, the largest: all of those near the eye, by default (render/shader/mirrors.ts). */
  mirrored?: number;
  /** The map's searchlights, which its chunk brings: the night fort's (fort/search/). */
  search?: Search;
  /** The colours, the sky and the haze it is drawn with in place of the map's own (fort/dress/); the sun keeps its direction. */
  air?: Pick<WorldDef, 'tints' | 'sky' | 'fog' | 'sun'>;
  /** The map's weak spots, which its chunk brings: the night fort's (fort/weak/). */
  weak?: WeakDraw;
  /**
   * GLSL of VERT at //CROWD, which its chunk brings: the palace's crowd on its stands (palace/crowd.ts),
   * marked in Decor.land by its layer and moved by the scene's Cw uniform (render.ts: the clock,
   * Renderer.setCrowd()'s excitement and wave).
   */
  crowd?: string;
  /**
   * GLSL of VERT at //CROWD on a map without a crowd, which its chunk brings: the landing's sea raised by the storm's
   * swell (weather/swell.ts), which defines CROWD and crowd() as the crowd's does.
   */
  swell?: string;
  /** The map's weather, which its chunk brings: the landing's storm (weather/pass.ts), driven by render/weather.ts. */
  weather?: WeatherMaker;
  motes?: (def: Pick<WorldDef, 'fires'>) => (out: Out, eye: Vec3, fwd: Vec3, now: number) => void;
  /**
   * The drawer of the landing's barges (assault/barge/draw.ts), which the landing's map's chunk
   * brings: each frame at the round's tick `t` (CtfScene.landing; none drawn without it) and the
   * frame's time `now` (s), its rigid parts as `pieces` of the store; `holder` (CtfScene) holds the hill.
   */
  barges?: (
    def: Pick<WorldDef, 'assault'>,
  ) => (
    out: Out,
    eye: Vec3,
    fwd: Vec3,
    t: number | undefined,
    now: number,
    pieces?: Pieces,
    lanes?: readonly LaneState[],
    holder?: number,
    leader?: LeaderScene,
  ) => void;
  /**
   * What tells who holds the map's works (the landing's bunkers' banners, beachhead/banners.ts),
   * which its chunk brings: each frame, the pieces of the store of the team `holder`
   * (CtfScene.holder; none while nobody is known to).
   */
  held?: (pieces: Pieces, holder: number | undefined) => void;
  /**
   * The drawer of who lies on the caves' finds and of what is still to take (caves/dead/), which the caves'
   * chunk brings: each frame from `eye` at the time `t` (s), by the latest snapshot's caves (CtfScene.caves;
   * without one all is there) and the own class's racks.
   */
  laid?: (
    out: Out,
    pieces: Pieces,
    eye: Vec3,
    t: number,
    now: CtfScene['caves'],
    set: CtfScene['rackSet'],
  ) => void;
  /**
   * The drawer of the Dictator's lightning and shock wave (boss/storm/), which the palace's chunk
   * brings, made with the renderer: each frame at the time `now` (s), from the latest snapshot
   * (CtfScene.duel). What it draws glows and casts no shadow. The Jarl's marks, his axe's trail and
   * his howl (boss/jarl/) come the same way, with his den's chunk.
   */
  storm?: (
    world: World,
  ) => (out: Out, eye: Vec3, now: number, duel: CtfScene['duel'], pieces: Pieces) => void;
  /**
   * The drawer of the Dictator's shell of stones and of his balls of energy (boss/shell/), which the
   * palace's chunk brings, made with the renderer: each frame `solids` reads the latest snapshot at the
   * time `now` (s) and hands the stones, which cast shadows, as pieces of the store; then `glows`
   * appends what glows.
   */
  /** The pass of what glows and is seen through over the finished scene (guards/laser/), which the guards' chunk brings, with their chief's (guards/energy.ts), made with the renderer. */
  lasers?: (
    gl: WebGL2RenderingContext,
    world: World,
    target: Pick<Targets, 'layers' | 'art'>,
  ) => LaserPass;
  shell?: (world: World) => {
    solids: (pieces: Pieces, now: number, duel: CtfScene['duel']) => void;
    glows: (out: Out, eye: Vec3) => void;
  };
};
/** A map's searchlights (Decor.search, the night fort's, fort/search/): what the renderer asks of them each frame, for the pools of CtfScene.pools. */
export interface Search {
  /** Adds the lamps' own pieces, turned to their pools. */
  pieces: (pieces: Pieces, pools: readonly Pool[] | undefined) => void;
  /**
   * Fills `sl` for the view `vp`, and gives each beam in it a shadow map after the `maps` taken, `most` in
   * all: its matrix in `m`, 16 floats a map. Returns how many are taken now. Those maps hold the still scenery alone.
   */
  aim: (
    vp: Float32Array,
    pools: readonly Pool[] | undefined,
    m: Float32Array,
    maps: number,
    most: number,
  ) => number;
  /** The shader's Sl (fort/search/glsl.ts). */
  sl: Float32Array;
}
/** The host's word of a blow on a weak spot, or of its break. */
export type WeakTold = Extract<ServerText, { t: 'weak' }>;
/** A fort's weak spots as a match has them (CtfScene.weak): their states, and what the host told since the last frame, emptied as it is drawn. */
export interface WeakScene {
  spots: readonly Readonly<WeakState>[];
  told: WeakTold[];
}
/** What the renderer asks each frame of what draws them. `now` in seconds. */
export interface WeakDraw {
  /** Adds each as it stands; whole and still without a scene. */
  pieces: (pieces: Pieces, scene: WeakScene | undefined, eye: Vec3, now: number) => void;
  /** Appends the blink of the closed ones and the debris that flies: no shadow. */
  glow: (out: Out, now: number) => void;
}
/** What Highline's chunk brings to a map drawn as the city (townly()): see highline.ts. */
export interface City {
  /** The city's vertices as they are drawn, and the fine detail apart (townOf()). */
  town: (world: World) => { base: number[]; detail: Detail | undefined };
  /** The world as it is drawn: its buildings down to the street and the skyline round them (city/drawn.ts city()). */
  drawn: (world: World) => World;
  /** The street under the brushes (city/street.ts street()). */
  street: (def: WorldDef) => number[];
  /** The parks' trees (city/skyline.ts trees()). */
  trees: (def: WorldDef) => number[];
  /** The factions' banners and statues at the bases of the map it was loaded for (highline/crest.ts). */
  crests: number[];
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

/** No scenery: a map drawn as the city (townly()) then has its brushes, plain, without Highline's look and skyline (City). */
export const BARE: Decor = { land: [], sky: [] };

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
