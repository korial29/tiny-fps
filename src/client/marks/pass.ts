// Draws the marks (book.ts) over the map: one buffer, one draw, the depth tested and left alone.
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { drawBuffers } from '../render/attachments';
import { linkProgram } from '../render/program';
import { fogOf } from '../render/scene';
import type { Targets } from '../render/types';
import { FLOATS } from './book';
import type { Book } from './book';
import { MARK_FRAG, MARK_VERT } from './glsl';

export interface MarkPass {
  /** Makes what GL owns, on creation and on a restored context. Leaves its own program and arrays bound. */
  setup(): void;
  /**
   * Draws the marks in the frame's view `vp` from `eye`. False when there are none: the program in
   * use is still the caller's.
   */
  draw(vp: Float32Array, eye: Vec3): boolean;
  /** Frees it all. */
  free(): void;
}

/** The pass of the marks of `book`; `target`: the scene's targets, read at each draw (Targets.layers). */
export const createMarkPass = (
  gl: WebGL2RenderingContext,
  world: World,
  book: Book,
  target: Pick<Targets, 'layers'>,
): MarkPass => {
  const haze = fogOf(world.def)[3];
  let prog: WebGLProgram;
  let at: Record<string, WebGLUniformLocation>;
  let vao: WebGLVertexArrayObject;
  let buf: WebGLBuffer;
  /** Not drawn yet: the first frame draws them all gone, for the driver to make its pipeline then, not at the first shot. */
  let cold = true;
  const send = (first: number, n: number) =>
    gl.bufferSubData(gl.ARRAY_BUFFER, first * 4, book.v, first, n);
  /** Vertices the frame draws. */
  let n = 0;
  const count = (_: number, k: number) => void (n += k);
  const drawn = (first: number, k: number) => gl.drawArrays(gl.TRIANGLES, first, k);
  return {
    setup() {
      [prog, at] = linkProgram(gl, MARK_VERT, MARK_FRAG, ['m', 'E', 'T']) as [
        WebGLProgram,
        typeof at,
      ];
      gl.bindVertexArray((vao = gl.createVertexArray()));
      gl.bindBuffer(gl.ARRAY_BUFFER, (buf = gl.createBuffer()));
      gl.bufferData(gl.ARRAY_BUFFER, book.v, gl.DYNAMIC_DRAW);
      [4, 4, 2].reduce((from, size, i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, from * 4);
        return from + size;
      }, 0);
      cold = true;
    },
    draw(vp, eye) {
      n = 0;
      book.runs(count);
      if (!n && !cold) {
        return false;
      }
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      book.sent(send);
      gl.uniformMatrix4fv(at.m, false, vp);
      gl.uniform3fv(at.E, eye);
      gl.uniform2f(at.T, book.time(), haze);
      // The colour alone (render/attachments.ts): the pixel mode's lines read the wall, not the mark.
      drawBuffers(gl, target.layers, false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
      gl.depthMask(false);
      // Only the places in use (2026-12-29): one mark drew the whole reserve, 64,704 vertices on High.
      book.runs(drawn);
      if (cold && !n) {
        drawn(0, 3);
      }
      cold = false;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      drawBuffers(gl, target.layers, true);
      return true;
    },
    free() {
      gl.deleteProgram(prog);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buf);
    },
  };
};
