// Draws the puffs (puffs.ts) over the finished scene: one buffer, one draw.
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { daylight, fogOf, fogRef } from '../render/scene';
import { linkProgram } from '../render/program';
import { drawBuffers } from '../render/attachments';
import type { Targets } from '../render/types';
import { GLOWS, MOST, PUFF } from './constants';
import type { RocketFx } from './fx';
import { PUFF_FRAG, PUFF_VERT } from './glsl';
import { TEXELS, noise } from './noise';

const NAMES = ['m', 'E', 'R', 'G', 'F', 'T', 'U', 'N', 'L', 'K', 'S', 'V', 'Pd'];
/** The texture unit of the billows, for good: the scene's go up to 8, and 10 (render/gpu.ts, Decor.ink). */
const UNIT = 9;

export interface PuffPass {
  /** Makes what GL owns, on creation and on a restored context. */
  setup(): void;
  /**
   * Blends the puffs of `fx` over the frame, its view `vp` from `eye` with the axes `axes`; greyed in
   * a `vision`. False when there is none to draw: the program in use is still the caller's.
   */
  draw(fx: RocketFx, vp: Float32Array, eye: Vec3, axes: Vec3[], vision: boolean): boolean;
}

/** The smoke's colours in the light of the map: toward the sun and away from it. It stays pale in the dark, or it would not read as smoke. */
export const smokeRgb = (world: World): [Vec3, Vec3] => {
  const [above, side] = daylight(world.def);
  const grey = (c: number[]) => (c[0] + c[1] + c[2]) / 3;
  const { color } = world.def.sun;
  /** Nearly white: a third of the light's own tint. */
  const pale = (c: number[]) => c.map(v => grey(c) + (v - grey(c)) / 3) as Vec3;
  const lit = pale(above.map((c, i) => 0.8 * c + 0.45 * color[i]));
  const k = Math.max(0.8, Math.min(1.5, grey(lit))) / Math.max(grey(lit), 1e-3);
  const j = Math.max(0.42, Math.min(0.75, 1.6 * grey(side))) / Math.max(grey(side), 1e-3);
  return [lit.map(c => c * k) as Vec3, pale(side).map(c => c * j) as Vec3];
};

/** The classic puffs' Pd: no steps, no gain. */
const NONE = new Float32Array([0, 0]);

/** The puffs' pass; `target`: the scene's targets they blend into, read at each draw (Targets.layers). */
export const createPuffPass = (
  gl: WebGL2RenderingContext,
  world: World,
  sunDir: Vec3,
  target: Pick<Targets, 'layers' | 'art'>,
): PuffPass => {
  const floats = new Float32Array((MOST[0] + MOST[1] + GLOWS) * PUFF);
  const grain = noise();
  const [lit, dark] = smokeRgb(world);
  let prog: WebGLProgram;
  let at: Record<string, WebGLUniformLocation>;
  let vao: WebGLVertexArrayObject;
  let buf: WebGLBuffer;
  /** Not drawn yet: the first frame draws an empty one, for the driver to make its pipeline then. */
  let cold = true;
  return {
    setup() {
      [prog, at] = linkProgram(gl, PUFF_VERT, PUFF_FRAG, NAMES) as [WebGLProgram, typeof at];
      gl.bindVertexArray((vao = gl.createVertexArray()));
      gl.bindBuffer(gl.ARRAY_BUFFER, (buf = gl.createBuffer()));
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, PUFF * 4, i * 16);
        gl.vertexAttribDivisor(i, 1);
      }
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0 + UNIT);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, TEXELS, TEXELS, 0, gl.RG, gl.UNSIGNED_BYTE, grain);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(at.N, UNIT);
      gl.uniform3fv(at.L, lit);
      gl.uniform3fv(at.K, dark);
      gl.uniform4fv(at.F, fogOf(world.def));
      gl.uniform1f(at.U, fogRef(world.def));
      cold = true;
    },
    draw(fx, vp, eye, axes, vision) {
      const n = fx.puffs.write(floats) || +cold;
      if (!n) {
        return false;
      }
      cold = false;
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      // A new store each frame: the GPU still reads the last one's.
      gl.bufferData(gl.ARRAY_BUFFER, floats, gl.STREAM_DRAW, 0, n * PUFF);
      gl.uniformMatrix4fv(at.m, false, vp);
      gl.uniform3fv(at.E, eye);
      gl.uniform3fv(at.R, axes[0]);
      gl.uniform3fv(at.G, axes[1]);
      gl.uniform3fv(
        at.S,
        axes.map(
          (a, i) => (a[0] * sunDir[0] + a[1] * sunDir[1] + a[2] * sunDir[2]) * (i > 1 ? -1 : 1),
        ),
      );
      gl.uniform1f(at.T, fx.time());
      gl.uniform1f(at.V, +vision);
      // The pixel mode's steps of their opacity and its smoke's gain (Art.puffs), else none.
      gl.uniform2fv(at.Pd, target.art?.puffs ?? NONE);
      // Blended: the colour alone (render/attachments.ts).
      drawBuffers(gl, target.layers, false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      drawBuffers(gl, target.layers, true);
      return true;
    },
  };
};
