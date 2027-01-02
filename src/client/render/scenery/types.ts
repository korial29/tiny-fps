// The shape of a map's scenery as the generic renderer sees it: what a map registers
// (maps/sceneries.ts) so that the renderer never names a map. See render/scenery/registry.ts.
import type { World, WorldDef } from '../../../shared/world';
import type { Crests } from '../../emblem/crests';
import type { DetailLayout } from '../detail/detail';
import type { Decor } from '../scene';

/**
 * How a run of the ground's last vertices is drawn, each in its own pass of render.ts: the Earth
 * that goes with the eye (`heavens`), see-through surfaces nobody stands on (`veil`), undergrowth
 * drawn near the eye only (`grass`), glass blended after the sky (`glass`), smoke and fire
 * (`smoke`), and water drawn after what stands in it (`sea`).
 */
export type LayerRole = 'heavens' | 'veil' | 'grass' | 'glass' | 'smoke' | 'sea';

/** The undergrowth's tiles (Layer.tiles): what render/detail/tiles.ts culls it by. */
export interface GrassTiles {
  /** Metres a tile spans. */
  size: number;
  /** Metres from the eye within which a tile of the fine plants is drawn. */
  reach: number;
  /** How many of the layer's first vertices are the plants' far shapes, in tiles of their own. */
  low: number;
  /** Metres from the eye within which a tile of those far shapes is drawn. */
  far: number;
  /**
   * How many of the layer's very first vertices, before the far shapes, are their stand-ins seen
   * from further still (the landing's dune from the barges): drawn from `far` to `end`, faded in
   * as the far shapes fade out. None by default.
   */
  distant?: number;
  /** Metres from the eye within which a tile of those stand-ins is drawn. */
  end?: number;
}

/** A run of the ground's last vertices, drawn apart (ground.ts). */
export interface Layer {
  role: LayerRole;
  /** Its vertices' count. */
  n: number;
  /** The undergrowth's tiles (`grass`). */
  tiles?: GrassTiles;
}

/**
 * What the map draws by instance (Decor.instances, render/instanced/): finely within `near` metres
 * of the eye, cheaply past it to `far`, past which none is drawn.
 */
export interface InstancedLayer {
  near: number;
  far: number;
}

/**
 * A map's vertices drawn once (sceneryOf()), where its small detail lies among them, the last of
 * the opaque ones (render/detail/): undefined on a map that hands none; then its layers, the
 * ground's last vertices, in their order.
 */
export interface Scenery {
  v: number[];
  detail?: DetailLayout;
  /** How many vertices of dressing (Decor.dressing, render/detail/steps.ts) end the opaque ones; none by default. */
  dressed?: number;
  layers?: Layer[];
  instanced?: InstancedLayer;
}

/** The fields of a map the shader's choices read. */
export type ShaderDef = Pick<WorldDef, 'scenery' | 'seam' | 'relief' | 'cove' | 'open'>;

/**
 * The places in the scene's fragment shader (frag.ts) where a scenery's GLSL goes, what the map's
 * chunk brings (Decor.shader), under its own `#ifdef`: after the craters' helpers (`head`); in the sky toward a direction, a glow
 * added (`skyGlow`) then what is laid over it (`sky`); the stars of the clear sky (`stars`); after
 * the noises (`noise`); the body of the ORB program (`orb`); how much of a pixel the sky takes
 * (`skyFade`); the layers its own code shades before the texture (`own`); the stone's tone
 * (`stone`); the rocks (`rock`); the stone's height (`height`); its surfaces' relief (`surface`)
 * and highlight (`spec`); before the lights (`lit`); the reflection (`reflect`); the fog (`fog`);
 * then on the pixel's colour a glow added (`glow`) and what is laid over it (`over`).
 */
export type FragHook =
  | 'head'
  | 'skyGlow'
  | 'sky'
  | 'stars'
  | 'noise'
  | 'orb'
  | 'skyFade'
  | 'own'
  | 'stone'
  | 'rock'
  | 'height'
  | 'surface'
  | 'spec'
  | 'lit'
  | 'reflect'
  | 'fog'
  | 'glow'
  | 'over';

/**
 * The places where a scenery wraps the shader's default code rather than adds to it: the fog
 * layer's define (`fy`, FY_LAND by default) the sky's colour (`clearSky`, CLEAR_SKY)
 * and the stone's texture (`regolith`, REGOLITH).
 */
export type FragFold = 'fy' | 'clearSky' | 'regolith';

/** What a scenery's chunk brings to the scene's shaders (Decor.shader). */
export interface SceneryShader {
  /** Its defines for a program of the map `def` (`land`: the map's own program), before the program's others. */
  defines?: (def: ShaderDef, land: boolean) => string;
  /** Whether the pixel mode draws no ink on the map's own things (pixel/edges.ts): the caves' rock (the user, 2026-12-28); fighters, arms and foliage keep theirs. */
  bareRock?: boolean;
  /** Whether it draws none on the map's loose ground alone, whose vertices are marked (LOOSE) and whose GLSL holds PIXEL_GROUND: the moon's craters and crests (the user, 2027-01-02). */
  bareGround?: boolean;
  /** Its defines after the program's others. */
  late?: (def: ShaderDef, land: boolean) => string;
  /** Whether the map has a globe in its sky, drawn by its own program (ORB) at half size. */
  orb?: (def: ShaderDef) => boolean;
  /** Whether the map's ground takes footprints (createPrints, PRINTS). */
  prints?: (def: ShaderDef) => boolean;
  /** Whether the map's clear sky shows the stars (the shader's Sn). */
  stars?: (def: ShaderDef) => boolean;
  /** The uniforms its GLSL adds. */
  uniforms?: readonly string[];
  /** Its GLSL at each place it adds to (FragHook). */
  glsl?: Partial<Record<FragHook, string>>;
  /** Its GLSL around the default code at each place it wraps (FragFold). */
  folds?: Partial<Record<FragFold, (fallback: string) => string>>;
}

/** A kind of scenery, registered in maps/sceneries.ts: the generic renderer asks it for all it draws. */
export interface MapScenery {
  /** Whether the map `def` is drawn with this scenery. */
  of: (def: Pick<WorldDef, 'scenery'>) => boolean;
  /** Whether its Decor shows the factions' crests: decor() then builds it again for another pair. */
  crests?: boolean;
  /**
   * Its own chunk, loaded with import() (decor()): the map's Decor, with the factions' `crests`
   * at its bases where it shows them.
   */
  load: (def: WorldDef, crests: Crests) => Promise<Decor>;
  /** All the map's vertices, drawn once, with `d` its Decor (BARE when it is not loaded). */
  scenery: (world: World, d: Decor) => Scenery;
}
