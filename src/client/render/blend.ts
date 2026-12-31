import { drawBuffers } from './attachments';
import type { Setter } from './shader';

type Uni = (f: Setter, n: string, ...a: unknown[]) => void;

/**
 * The sea over what stands in it: first what it lets through, multiplied into the frame and
 * leaving the depth alone, then the light it adds (WATER in shore.ts). Its vertices are the last
 * `n` before `first`. It writes every colour attachment, unlike the other blended draws here: in
 * the pixel mode's G-buffer (render/pixel/gbuffer.ts) the first pass multiplies what is under the
 * water by 0 and the second adds the surface's own, so no line is drawn under it.
 * Where it `swells` (Decor.swell) the first writes its depth too: the second then adds the nearest wave
 * alone, where each one behind it, drawn before it, added its light and burnt out the horizon.
 */
export const sea = (
  gl: WebGL2RenderingContext,
  uni: Uni,
  first: number,
  n: number,
  swells = false,
) => {
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  gl.depthMask(swells);
  uni('uniform1f', 'Z', 2);
  gl.drawArrays(gl.TRIANGLES, first - n, n);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.depthMask(true);
  uni('uniform1f', 'Z', 1);
  gl.drawArrays(gl.TRIANGLES, first - n, n);
  gl.disable(gl.BLEND);
};

/**
 * The canopy over what is seen through it, as the sea: what it lets through multiplied into the
 * frame, then the light it adds; it writes no depth. Its `n` vertices start at `at`.
 */
export const glass = (
  gl: WebGL2RenderingContext,
  uni: Uni,
  at: number,
  n: number,
  layers: number,
) => {
  drawBuffers(gl, layers, false);
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  uni('uniform1f', 'Z', 2);
  gl.drawArrays(gl.TRIANGLES, at, n);
  gl.blendFunc(gl.ONE, gl.ONE);
  uni('uniform1f', 'Z', 1);
  gl.drawArrays(gl.TRIANGLES, at, n);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  drawBuffers(gl, layers, true);
};

/** The smoke over all of it, its colour already times its alpha; a flame has none and adds. */
export const smoke = (gl: WebGL2RenderingContext, at: number, n: number, layers: number) => {
  drawBuffers(gl, layers, false);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.drawArrays(gl.TRIANGLES, at, n);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  drawBuffers(gl, layers, true);
};

/**
 * See-through surfaces over the finished scene, the nearest one a pixel and no other: their depth
 * first, with `depth`'s program (a hair back, so that the same surface passes after it), then their
 * colour by its alpha. Nothing to sort, and one layer shaded however many overlap.
 */
export const gauze = (
  gl: WebGL2RenderingContext,
  depth: () => void,
  colour: () => void,
  draw: () => void,
  layers: number,
) => {
  depth();
  gl.colorMask(false, false, false, false);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1, 2);
  draw();
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(2, 4);
  gl.colorMask(true, true, true, true);
  colour();
  drawBuffers(gl, layers, false);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  draw();
  gl.disable(gl.BLEND);
  drawBuffers(gl, layers, true);
};
