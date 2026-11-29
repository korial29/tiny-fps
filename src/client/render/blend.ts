import type { Setter } from './shader';

type Uni = (f: Setter, n: string, ...a: unknown[]) => void;

/**
 * The sea over what stands in it: first what it lets through, multiplied into the frame and
 * leaving the depth alone, then the light it adds (WATER in shore.ts). Its vertices are the last
 * `n` before `first`.
 */
export const sea = (gl: WebGL2RenderingContext, uni: Uni, first: number, n: number) => {
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
  gl.depthMask(false);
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
export const glass = (gl: WebGL2RenderingContext, uni: Uni, at: number, n: number) => {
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
};

/** The smoke over all of it, its colour already times its alpha; a flame has none and adds. */
export const smoke = (gl: WebGL2RenderingContext, at: number, n: number) => {
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  gl.drawArrays(gl.TRIANGLES, at, n);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
};
