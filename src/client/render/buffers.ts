import { STRIDE } from '../mesh';
import { data, filled, stored, used } from '../store';
import type { Verts } from '../verts';
import { TAIL, TEXELS } from './constants';

/**
 * The frame's buffers taken in turn. Writing the frame's vertices into the buffer the GPU still
 * reads for the frame before made the driver wait for it (or copy it whole): with three, the
 * buffer written was last drawn two frames ago.
 */
export const RING = 3;

/** One of the frame's buffers: the ground at its head, then the frame's vertices; its size in bytes. */
interface Slot {
  vao: WebGLVertexArrayObject;
  buf: WebGLBuffer;
  cap: number;
}

/** The frame's buffer and the store's, the vertex arrays that read them, and what each frame sends. */
export interface Buffers {
  /** The vertex arrays of this frame's buffer (one of RING, changed by upload) and of the store's, and this frame's buffer. */
  main: WebGLVertexArrayObject;
  kept: WebGLVertexArrayObject;
  frameBuf: WebGLBuffer;
  none: WebGLVertexArrayObject;
  /** Makes the buffers and arrays again: on creation, and on a restored context. */
  setup: (copies?: { setup: (layout: () => void) => void }) => void;
  /** Moves to the next of the frame's buffers, binds it, and sends the frame's vertices `v` to it, then the pieces and the data made since the last frame. */
  upload: (v: Verts) => void;
}

export const createBuffers = (gl: WebGL2RenderingContext, ground: number[]): Buffers => {
  const tail = ground.length * 4;
  /** The frame's buffers, the one in use, and the frame's vertices as the GPU takes them, kept from frame to frame. */
  let ring: Slot[] = [];
  let at = 0;
  let floats = new Float32Array(0);
  /** The store's floats sent and room, its data texture (store.ts, unit 4), its rows, and the floats of `data` it holds. */
  let [sent, roomy, rows, read] = [0, 0, 0, 0];
  let [held, flesh] = [{} as WebGLBuffer, {} as WebGLTexture];
  /** (Re)allocates the bound buffer at cap bytes and puts the level back at its head. */
  const alloc = (cap: number) => {
    gl.bufferData(gl.ARRAY_BUFFER, cap, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(ground));
  };
  const B = {
    // Zeros before setup(), as the closures' lets were.
    ...({ main: {}, kept: {}, frameBuf: {}, none: {} } as Buffers),
    setup: copies => {
      // The store's data, read by texel: sent again whole on a new context.
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, (flesh = gl.createTexture()));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.activeTexture(gl.TEXTURE0);
      [rows, read] = [0, 0];
      B.none = gl.createVertexArray();
      const layout = () =>
        [3, 3, 4].reduce((at, size, i) => {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, at * 4);
          return at + size;
        }, 0);
      // The store's pieces: sent again whole on a new context.
      gl.bindVertexArray((B.kept = gl.createVertexArray()));
      gl.bindBuffer(gl.ARRAY_BUFFER, (held = gl.createBuffer()));
      layout();
      [sent, roomy] = [0, 0];
      // The meshes drawn by instance for good (render/instanced/), and the buffer of their copies.
      copies?.setup(layout);
      ring = Array.from({ length: RING }, () => {
        const s = { vao: gl.createVertexArray(), buf: gl.createBuffer(), cap: tail + TAIL };
        gl.bindVertexArray(s.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
        alloc(s.cap);
        layout();
        return s;
      });
      at = RING - 1;
      [B.main, B.frameBuf] = [ring[at].vao, ring[at].buf];
    },
    upload: v => {
      at = (at + 1) % RING;
      const s = ring[at];
      [B.main, B.frameBuf] = [s.vao, s.buf];
      gl.bindVertexArray(s.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, s.buf);
      if (tail + v.length * 4 > s.cap) {
        s.cap = tail + v.length * 8;
        alloc(s.cap);
      }
      // Into the same floats every frame: a new array of some two million a frame was a pause of its own.
      if (floats.length < v.length) {
        floats = new Float32Array(v.length * 2);
      }
      floats.set(v.a.subarray(0, v.length));
      gl.bufferSubData(gl.ARRAY_BUFFER, tail, floats.subarray(0, v.length));
      // The pieces made since the last frame, to the store's buffer (all of it when it has grown).
      if (sent < filled) {
        gl.bindBuffer(gl.ARRAY_BUFFER, held);
        if (roomy == stored.length) {
          gl.bufferSubData(gl.ARRAY_BUFFER, sent * 4, stored.subarray(sent, filled));
        } else {
          gl.bufferData(gl.ARRAY_BUFFER, stored, gl.STATIC_DRAW);
          roomy = stored.length;
        }
        sent = filled;
        gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
      }
      // The data made since the last frame, by whole rows of 2048 texels (all of it when it has grown).
      if (read < used) {
        const row = TEXELS * 4;
        const need = Math.ceil(used / row);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, flesh);
        if (need > rows) {
          // Room to grow, within the 2048 rows every WebGL2 allows (every skin and armour is some 1000).
          rows = Math.max(need, Math.min(need * 2, 2048));
          const all = new Float32Array(rows * row);
          all.set(data.subarray(0, used));
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TEXELS, rows, 0, gl.RGBA, gl.FLOAT, all);
        } else {
          const from = Math.floor(read / row);
          const part = new Float32Array((need - from) * row);
          part.set(data.subarray(from * row, used));
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, TEXELS, need - from, gl.RGBA, gl.FLOAT, part);
        }
        gl.activeTexture(gl.TEXTURE0);
        read = used;
      }
    },
  } as Buffers;
  return B;
};
