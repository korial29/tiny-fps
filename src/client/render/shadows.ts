// The frame's shadow maps (moved out of render.ts with the sun's near window, 2026-12-28): the sun's
// layer, one per mapped light, and with Renderer.shadows('fine') the near window's (cascade/).
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import type { pack } from './camera';
import { castPieces } from './cascade/cull';
import { NEAR_LAYER, SOFT_LAYER } from './cascade/data';
import type { Cast } from './cascade/data';
import { NOWHERE, nearSun } from './cascade/sun';
import { SHADOW } from './constants';
import type { createFill } from './fill';
import type { Gpu } from './gpu';
import type { Ground } from './ground';
import type { Instanced } from './instanced/instanced';
import { overhead } from './overhead';
import { SHARP } from './programs';
import type { Programs } from './programs';
import type { Decor } from './scene';
import type { createSession } from './state';
import type { Wild } from './wild';

export const createShadows = (
  gl: WebGL2RenderingContext,
  d: Decor,
  sunDir: Vec3,
  S: ReturnType<typeof createSession>,
  P: Programs,
  X: Gpu,
  F: ReturnType<typeof createFill>,
  { map, after }: Ground,
  copies: Instanced | undefined,
  /** Draws the frame's pieces, or those `from` one `to` before another (placePieces()). */
  place: (depth: Cast, from?: number, to?: number) => void,
  /** Draws the map's own pieces (Fill.mapPieces). */
  placeMap: (depth: Cast) => void,
  /** The map's animals: in the near window alone, too thin for the others' texels. */
  wild: Wild,
) => {
  const { uni, use } = P;
  /** Whether the sun has its near window (Renderer.shadows()). */
  let fine = false;
  const thinly = (from: number, to: number) => place('thin', from, to);
  const plainly = (from: number, to: number) => place(true, from, to);
  /** Points the maps' framebuffer at the layer, emptied, seen by `lm`. */
  const into = (layer: number, lm: Float32Array) => {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, X.shadows, 0, layer);
    uni('uniformMatrix4fv', 'm', false, lm);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  };
  /**
   * Draws what casts in the frustum of `lm` into the layer; `near`: the near window, if the layer is it or the wide
   * one under it. The ground only where the sun shows (`sunny`, Decor.sunlit); `still`: a searchlight's map, of the
   * still scenery alone (Decor.search).
   */
  const cast = (
    layer: number,
    lm: Float32Array,
    eye: Vec3,
    first: number,
    sunny: boolean,
    still: boolean,
    near?: Float32Array,
  ) => {
    const thin = near === lm;
    into(layer, lm);
    if (sunny) {
      map(lm, eye, thin ? 'thin' : true);
    }
    if (still) {
      return;
    }
    // The near copies drawn by instance (Landfall's palms), fading out with their near mesh;
    // then from after the undergrowth, which casts nothing: the glass, the smoke, the sea, what moves.
    // The near window has their trunks only, their crowns in a map of their own (SOFT_LAYER).
    copies?.draw(lm, eye, true, thin ? 'hard' : undefined);
    gl.drawArrays(gl.TRIANGLES, after, first - after + F.beamAt / STRIDE);
    if (near) {
      castPieces(lm, thin ? undefined : near, F.crowd, F.spans, F.pieces, thin ? thinly : plainly);
    } else {
      place(true);
    }
    if (F.mapPieces.length) {
      placeMap(thin ? 'thin' : true);
    }
    if (thin) {
      wild.draw(lm, eye, true);
    }
  };
  return {
    /** Renderer.shadows(): with the near window or not. */
    fine: (on: boolean, later = false) => {
      fine = on;
      X.near(on);
      P.flag(SHARP, on, later);
    },
    /**
     * The maps for the view `vp` from an eye looking along `yaw`, the sun's of `sunM`, those of the lights `pk`
     * and the searchlights' after them, `maps` in all; the frame's vertices from `first` on.
     * Leaves the maps' framebuffer bound, and the land's program in use.
     * Returns whether the sun's have the map in them (Decor.sunlit).
     */
    draw: (
      vp: Float32Array,
      eye: Vec3,
      yaw: number,
      sunM: Float32Array,
      pk: ReturnType<typeof pack>,
      maps: number,
      first: number,
    ): boolean => {
      // Layer 0: the sun, once; then one layer per mapped light.
      uni('uniform1f', 'Z', -1);
      // Unit 1 is unbound meanwhile: sampling a map the framebuffer writes is a feedback loop.
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, X.depth);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      use(P.shade);
      const sunny = d.sunlit?.seen(vp, eye) ?? true;
      // In a match's own view: not a picture's (portrait()), nor from overhead, whose window is its own; nor
      // where no place in the sun can be seen (Decor.sunlit), the window then nowhere for the shader.
      const near =
        fine && sunny && !S.posing && !overhead.at ? nearSun(sunDir, eye, yaw, sunM) : undefined;
      for (let i = 0; i <= maps; i++) {
        cast(
          i,
          i ? pk.m.subarray(i * 16 - 16, i * 16) : sunM,
          eye,
          first,
          sunny,
          i > pk.maps,
          i ? undefined : near?.m,
        );
      }
      if (fine) {
        if (near) {
          cast(NEAR_LAYER, near.m, eye, first, sunny, false, near.m);
          if (copies) {
            into(SOFT_LAYER, sunM);
            copies.draw(near.m, eye, true, 'soft');
          }
        }
        uni('uniform4fv', 'Wn', near ? near.wn : NOWHERE);
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      use(P.land);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, X.shadows);
      gl.activeTexture(gl.TEXTURE0);
      return sunny;
    },
  };
};
