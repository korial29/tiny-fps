import type { Cast } from './cascade/data';
import { GAP, cells, only, seen } from './cells';
import { STRIDE } from '../mesh';
import type { Programs } from './programs';
import type { Decor } from './scene';
import type { LayerRole, Scenery } from './scenery/types';
import { createTiles } from './detail/tiles';

/**
 * What the level draws: its vertices cut into the runs each pass draws, and the draws that go with
 * them. The scenery's layers (Scenery.layers), the ground's last vertices, are counted by their
 * role: each has its own pass in render.ts.
 */
export interface Ground {
  /** The Earth that goes with the eye (`heavens`), the last of the ground's vertices (the stars are the sky's). */
  heavensN: number;
  /** The sea (`sea`), the last of the ground's vertices: drawn apart, after what stands in it. */
  seaN: number;
  /** The smoke and fires (`smoke`), the last before the sea: drawn apart too, after the sky they rise into. */
  smokeN: number;
  /** The glass (`glass`), before the smoke: drawn apart, blended, after the sky seen through it. */
  glassN: number;
  /** The undergrowth (`grass`), before the glass: drawn near the eye only, in no shadow map. */
  grassN: number;
  /** What is see-through (`veil`), right after the opaque vertices: drawn apart, blended, after the sky; no shadow. */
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
  /** Draws the undergrowth's tiles in the frustum of `m` within GrassTiles.reach of `eye`. */
  grass: (m: Float32Array, at: ArrayLike<number>) => void;
  /**
   * Draws the ground's opaque runs in the frustum of `m`, the matrix the pass draws with; then the
   * map's small detail, if it hands one (render/detail/): its fine pieces within the switch distance
   * of `at` (times `scale`, Session.reach) and their stand-ins past it, but in a `shadow` pass, and
   * its simple program's pieces; then its dressing's step for the distance (detail/steps.ts). `whole`: with
   * what casts no shadow too (Decor.lit).
   */
  map: (
    m: Float32Array,
    at: ArrayLike<number>,
    shadow?: Cast,
    scale?: number,
    whole?: boolean,
  ) => void;
}

export const createGround = (
  gl: WebGL2RenderingContext,
  d: Decor,
  { v: ground, detail: laid, dressed = 0, layers = [] }: Scenery,
  P: Programs,
): Ground => {
  /** The vertices of the layer `role`, none when the scenery has no such layer. */
  const nOf = (role: LayerRole) => layers.find(l => l.role === role)?.n ?? 0;
  const heavensN = nOf('heavens');
  const seaN = nOf('sea');
  const smokeN = nOf('smoke');
  const glassN = nOf('glass');
  const grassN = nOf('grass');
  const veilN = nOf('veil');
  const opaque = ground.length / STRIDE - layers.reduce((n, l) => n + l.n, 0);
  const after = opaque + grassN + veilN;
  /** The undergrowth's tiles: how far from the eye each is drawn. */
  const {
    size: tile,
    reach,
    low: lowN,
    far: lowFar,
    distant: distN = 0,
    end = 0,
  } = layers.find(l => l.role === 'grass')?.tiles ?? { size: 1, reach: 0, low: 0, far: 0 };
  /** Where the map's small detail starts (render/detail/), the opaque vertices' last. */
  const fine = opaque - dressed - (laid?.n ?? 0);
  /** Those cut into runs, each pass drawing those in its view (cells.ts), and the draws of the last one. */
  const runs = cells(ground, fine, d.run);
  /** Those that cast a shadow somebody sees (Decor.sunlit): all, by default. */
  const casting =
    d.sunlit?.casts(runs) ??
    (d.lit ? only(runs, at => runs.first[at / 6] + runs.count[at / 6] > d.lit!) : runs);
  const draws = new Int32Array(runs.n * 2);
  const look = d.sight?.(ground, [runs]);
  const detail = laid && d.city!.detail(gl, ground, fine, laid, P);
  /** The dressing by distance (render/detail/steps.ts), after it. */
  const dressing = dressed ? d.dressing!.drawer(gl, opaque - dressed) : undefined;
  const panes = cells(ground.slice(after * STRIDE, (after + glassN) * STRIDE), glassN, 1e9);
  /** The undergrowth's tiles, and the draws of the last pass. */
  const tufts = createTiles(gl, ground, opaque + distN + lowN, grassN - distN - lowN, tile);
  /** The plants' far shapes, after their stand-ins (Decor.grassFar): tiles of their own. */
  const lows = createTiles(gl, ground, opaque + distN, lowN, tile);
  /** Their stand-ins past the far shapes, the undergrowth's first vertices (Decor.grassDistant): tiles of their own. */
  const dists = createTiles(gl, ground, opaque, distN, tile);
  const grass = (m: Float32Array, at: ArrayLike<number>) => {
    const n = tufts.pick(m, at, reach);
    const far = lowN ? lows.pick(m, at, lowFar) : 0;
    // With copies drawn by instance (render/instanced/), the undergrowth thins out by the pixel over its last 7 m (VERT's Gf).
    if (P.faded) {
      P.use(P.faded);
      P.uni('uniform2f', 'Gf', reach - 7, reach);
    }
    // The fine plants first, nearest the eye.
    tufts.draw(n);
    if (P.faded && far) {
      // They come in as the fine ones thin out, pixel for pixel, and go at GrassTiles.far.
      P.uni('uniform2f', 'Gf', lowFar - 12, lowFar);
      P.uni('uniform2f', 'Gn', reach - 7, reach);
    }
    lows.draw(far);
    // The stand-ins come in as the far shapes go, pixel for pixel, and go at GrassTiles.end.
    if (P.faded && distN) {
      const k = dists.pick(m, at, end);
      P.uni('uniform2f', 'Gf', end - 12, end);
      P.uni('uniform2f', 'Gn', lowFar - 12, lowFar);
      dists.draw(k);
    }
    if (P.faded) {
      P.uni('uniform2f', 'Gn', 0, 0);
      P.uni('uniform2f', 'Gf', 0, 0);
      P.use(P.land);
    }
  };
  const map: Ground['map'] = (m, at, shadow = false, scale = 1, whole = false) => {
    const n =
      shadow && !whole
        ? seen(casting, m, draws)
        : seen(runs, m, draws, GAP, undefined, 0, false, Infinity, look?.(m, at));
    for (let i = 0; i < n; i++) {
      gl.drawArrays(gl.TRIANGLES, draws[i * 2], draws[i * 2 + 1]);
    }
    detail?.draw(m, at, shadow, scale);
    dressing?.(m, at, !!shadow, scale);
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
    grass,
    map,
  };
};
