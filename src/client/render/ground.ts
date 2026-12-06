import type { World } from '../../shared/world';
import { cells, seen } from '../cells';
import { instanceDraw } from '../instances/draw';
import { STRIDE } from '../mesh';
import { lagoon } from '../landfall/shore';
import { plumes } from '../landfall/smoke';
import type { Buffers } from './buffers';
import type { Programs } from './programs';
import { GRASS_FAR, GRASS_REACH, GRASS_TILE, GROVE_FAR, GROVE_NEAR } from './scene';
import type { Decor, Scenery } from './scene';
import { createDetail } from './detail/detail';
import { createTiles } from './detail/tiles';

/** What the level draws: its vertices cut into the runs each pass draws, and the draws that go with them. */
export interface Ground {
  /** The Earth, the last of the ground's vertices (the stars are the sky's). */
  heavensN: number;
  /** Landfall's sea, the last of the ground's vertices: drawn apart, after what stands in it. */
  seaN: number;
  /** Its smoke and fires, the last before the sea: drawn apart too, after the sky they rise into. */
  smokeN: number;
  /** Its canopy's glass, before the smoke: drawn apart, blended, after the sky seen through it. */
  glassN: number;
  /** Its undergrowth, before the glass: drawn near the eye only, in no shadow map. */
  grassN: number;
  /** Seraphfall's see-through feathers, the last of the ground's vertices there: drawn apart, blended, after the sky; no shadow. */
  veilN: number;
  /** Draws those of their runs in the frustum of `m`. */
  veil: (m: Float32Array) => void;
  /** The ground's opaque vertices, before the undergrowth, the Earth, the glass, the smoke and the sea. */
  opaque: number;
  /** Where what follows the undergrowth starts: the glass, the smoke, the sea. */
  after: number;
  /** The glass, right after them, as one run: its two passes are skipped when it is out of view. */
  panes: ReturnType<typeof cells>;
  paned: Int32Array;
  /** What the map draws by instance (instances/): Landfall's palms. */
  trees: ReturnType<typeof instanceDraw> | undefined;
  /**
   * Draws the palms in the frustum of `m`: near ones within GROVE_NEAR of `at`, far ones past it to
   * GROVE_FAR unless `shadow`, with their own program (`leaves`, else the land's dither `faded`) but in a shadow pass.
   */
  palms: (m: Float32Array, at: ArrayLike<number>, shadow?: boolean) => void;
  /** Draws the undergrowth's tiles in the frustum of `m` within GRASS_REACH of `eye`. */
  grass: (m: Float32Array, at: ArrayLike<number>) => void;
  /**
   * Draws the ground's opaque runs in the frustum of `m`, the matrix the pass draws with; then the
   * map's small detail, if it hands one (render/detail/): its fine pieces within the switch distance
   * of `at` and their stand-ins past it, but in a `shadow` pass, and its simple program's pieces.
   */
  map: (m: Float32Array, at: ArrayLike<number>, shadow?: boolean) => void;
}

export const createGround = (
  gl: WebGL2RenderingContext,
  world: World,
  d: Decor,
  { v: ground, detail: laid }: Scenery,
  P: Programs,
  B: Buffers,
): Ground => {
  const heavensN = world.def.scenery === 'moon' ? d.sky.length / STRIDE : 0;
  const seaN = world.def.scenery === 'beach' ? lagoon(world.def).length / STRIDE : 0;
  const smokeN = seaN && plumes(world.def, d.blazes).length / STRIDE;
  const glassN = seaN && (d.glass?.length ?? 0) / STRIDE;
  const grassN = seaN && (d.grass?.length ?? 0) / STRIDE;
  const veilN = (world.def.scenery === 'seraph' ? (d.veil?.length ?? 0) : 0) / STRIDE;
  const opaque = ground.length / STRIDE - heavensN - grassN - glassN - smokeN - seaN - veilN;
  const after = opaque + grassN + veilN;
  /** Where the map's small detail starts (render/detail/), the opaque vertices' last. */
  const fine = opaque - (laid?.n ?? 0);
  /** Those cut into runs, each pass drawing those in its view (cells.ts), and the draws of the last one. */
  const runs = cells(ground, fine);
  const draws = new Int32Array(runs.n * 2);
  const detail = laid && createDetail(gl, ground, fine, laid, P);
  const panes = cells(ground.slice(after * STRIDE, (after + glassN) * STRIDE), glassN, 1e9);
  /** The undergrowth's tiles, and the draws of the last pass. */
  const lowN = seaN && (d.grassFar ?? 0);
  const tufts = createTiles(gl, ground, opaque + lowN, grassN - lowN, GRASS_TILE);
  /** The plants' far shapes, the undergrowth's first vertices (Decor.grassFar): tiles of their own. */
  const lows = createTiles(gl, ground, opaque, lowN, GRASS_TILE);
  const trees = seaN && d.instances ? instanceDraw(gl, d.instances) : undefined;
  const palms = (m: Float32Array, at: ArrayLike<number>, shadow = false) => {
    if (!trees) {
      return;
    }
    const own = P.leaves ?? P.faded;
    if (!shadow && own) {
      P.use(own);
    }
    trees.draw(m, at, GROVE_NEAR, GROVE_FAR, shadow, sm => P.uni('uniform1i', 'Sm', sm));
    gl.bindVertexArray(B.main);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
    if (!shadow && own) {
      P.use(P.land);
    }
  };
  const grass = (m: Float32Array, at: ArrayLike<number>) => {
    const n = tufts.pick(m, at, GRASS_REACH);
    const far = lowN ? lows.pick(m, at, GRASS_FAR) : 0;
    // With the palms by instance, the undergrowth thins out by the pixel over its last 7 m (VERT's Gf).
    if (P.faded) {
      P.use(P.faded);
      P.uni('uniform2f', 'Gf', GRASS_REACH - 7, GRASS_REACH);
    }
    // The fine plants first, nearest the eye.
    tufts.draw(n);
    if (P.faded && far) {
      // They come in as the fine ones thin out, pixel for pixel, and go at GRASS_FAR.
      P.uni('uniform2f', 'Gf', GRASS_FAR - 12, GRASS_FAR);
      P.uni('uniform2f', 'Gn', GRASS_REACH - 7, GRASS_REACH);
    }
    lows.draw(far);
    if (P.faded) {
      P.uni('uniform2f', 'Gn', 0, 0);
      P.uni('uniform2f', 'Gf', 0, 0);
      P.use(P.land);
    }
  };
  const map = (m: Float32Array, at: ArrayLike<number>, shadow = false) => {
    const n = seen(runs, m, draws);
    for (let i = 0; i < n; i++) {
      gl.drawArrays(gl.TRIANGLES, draws[i * 2], draws[i * 2 + 1]);
    }
    detail?.draw(m, at, shadow);
  };
  const veils = cells(ground.slice(opaque * STRIDE, (opaque + veilN) * STRIDE), veilN);
  const veilDraws = new Int32Array(veils.n * 2);
  const veil = (m: Float32Array) => {
    const n = seen(veils, m, veilDraws);
    for (let i = 0; i < n; i++) {
      gl.drawArrays(gl.TRIANGLES, opaque + veilDraws[i * 2], veilDraws[i * 2 + 1]);
    }
  };
  return {
    veilN,
    veil,
    heavensN,
    seaN,
    smokeN,
    glassN,
    grassN,
    opaque,
    after,
    panes,
    paned: new Int32Array(2),
    trees,
    palms,
    grass,
    map,
  };
};
