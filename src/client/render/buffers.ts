import { STRIDE } from '../mesh';
import { data, filled, stored, used } from './store';
import type { Verts } from '../verts';
import type { WorldDef } from '../../shared/world';
import { BEACH_TAIL, BOSS_TAIL, CAVES_TAIL, REVOLT_TAIL, TAIL, TEXELS } from './constants';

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
  /** The level's vertices, STRIDE floats each, as the GPU has them: read, never written. */
  readonly level: Float32Array;
  /** Makes the buffers and arrays again: on creation, and on a restored context. */
  setup: (copies?: { setup: (layout: () => void) => void }) => void;
  /** Moves to the next of the frame's buffers, binds it, and sends the frame's vertices `v` to it, then the pieces and the data made since the last frame. */
  upload: (v: Verts) => void;
}

/** Whether a boss is fought on the map `def`: his fight's frames are the heaviest (BOSS_TAIL). */
export const fought = (def: Pick<WorldDef, 'den' | 'yard' | 'altar' | 'scenery'>): boolean =>
  !!(def.den || def.yard || def.altar) || def.scenery === 'palace';

/** Bytes each of the frame's buffers starts with on the map `def`. */
export const tailOf = (
  def: Pick<WorldDef, 'den' | 'yard' | 'altar' | 'caves' | 'scenery'>,
): number =>
  def.caves
    ? CAVES_TAIL
    : fought(def)
      ? BOSS_TAIL
      : def.scenery === 'beach'
        ? BEACH_TAIL
        : def.scenery === 'revolt'
          ? REVOLT_TAIL
          : TAIL;

/** `start`: bytes the frame's vertices have room for from the start (tailOf()). */
export const createBuffers = (
  gl: WebGL2RenderingContext,
  ground: number[],
  start = TAIL,
): Buffers => {
  /**
   * The level as the GPU takes it, made once for the RING buffers and a restored context, not one copy
   * for each: 26 MB on Highline, in place of the 53 MB array `ground`, which nothing keeps after this.
   */
  const level = new Float32Array(ground);
  const tail = level.byteLength;
  /** The frame's buffers, the one in use, and the frame's vertices as the GPU takes them, kept from frame to frame. */
  let ring: Slot[] = [];
  let at = 0;
  let floats = new Float32Array(start / 4);
  /** The store's floats sent and room, its data texture (store.ts, unit 4), its rows, and the floats of `data` it holds. */
  let [sent, roomy, rows, read] = [0, 0, 0, 0];
  let [held, flesh] = [{} as WebGLBuffer, {} as WebGLTexture];
  /** (Re)allocates the bound buffer at cap bytes and puts the level back at its head. */
  const alloc = (cap: number) => {
    gl.bufferData(gl.ARRAY_BUFFER, cap, gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, level);
  };
  /**
   * The bound slot `s` made again at `s.cap` bytes: the level at its head copied on the GPU from the
   * old buffer, its vertex array pointed at the new one. Sending the level again from the CPU (and
   * making its floats anew) when a crowd grew the frame's vertices stalled that frame by 70 to 80 ms
   * on Landfall, once for each of the RING buffers (2026-12-18).
   */
  const grow = (s: Slot) => {
    const grown = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, grown);
    gl.bufferData(gl.ARRAY_BUFFER, s.cap, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.COPY_READ_BUFFER, s.buf);
    gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ARRAY_BUFFER, 0, 0, tail);
    gl.deleteBuffer(s.buf);
    s.buf = B.frameBuf = grown;
    layout();
  };
  /** The vertex layout (position, normal, colour and material) of the bound buffer, into the bound array. */
  const layout = () =>
    [3, 3, 4].reduce((at, size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, at * 4);
      return at + size;
    }, 0);
  /**
   * The store's buffer made again with the room of `stored`: the pieces already sent copied on the GPU,
   * the store's vertex array pointed at it. Sending the whole store again (43 MB and more once a match
   * has built its pieces) when a new piece grew it stalled that frame by some 25 ms.
   */
  const regrow = (back: WebGLVertexArrayObject) => {
    const grown = gl.createBuffer();
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, grown);
    gl.bufferData(gl.COPY_WRITE_BUFFER, stored.byteLength, gl.STATIC_DRAW);
    if (sent) {
      gl.bindBuffer(gl.COPY_READ_BUFFER, held);
      gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, sent * 4);
    }
    gl.deleteBuffer(held);
    held = grown;
    gl.bindVertexArray(B.kept);
    gl.bindBuffer(gl.ARRAY_BUFFER, held);
    layout();
    gl.bindVertexArray(back);
    roomy = stored.length;
  };
  /** Makes the store's texture, bound to unit 4. */
  const texture = () => {
    gl.bindTexture(gl.TEXTURE_2D, (flesh = gl.createTexture()));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  };
  /**
   * The store's texture, in use, made again with room for `rows`, its first `full` rows copied on the
   * GPU: the first woman to join a match had 42 MB sent again in one frame (2026-12-28). The copy
   * reads a float texture through a framebuffer, which EXT_color_buffer_float allows; without it,
   * or with nothing sent yet (a restored context), all of the data is to be sent.
   */
  const widen = (full: number) => {
    const old = flesh;
    const copied = full > 0 && !!gl.getExtension('EXT_color_buffer_float');
    if (copied) {
      texture();
    } else {
      read = 0;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, TEXELS, rows, 0, gl.RGBA, gl.FLOAT, null);
    if (copied) {
      const bound = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
      const from = gl.createFramebuffer();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, TEXELS, full);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound);
      gl.deleteFramebuffer(from);
      gl.deleteTexture(old);
    }
  };
  const B = {
    // Zeros before setup(), as the closures' lets were.
    ...({ main: {}, kept: {}, frameBuf: {}, none: {}, level } as Buffers),
    setup: copies => {
      // The store's data, read by texel: sent again whole on a new context.
      gl.activeTexture(gl.TEXTURE4);
      texture();
      gl.activeTexture(gl.TEXTURE0);
      [rows, read] = [0, 0];
      B.none = gl.createVertexArray();
      // The store's pieces: sent again whole on a new context.
      gl.bindVertexArray((B.kept = gl.createVertexArray()));
      gl.bindBuffer(gl.ARRAY_BUFFER, (held = gl.createBuffer()));
      layout();
      [sent, roomy] = [0, 0];
      // The meshes drawn by instance for good (render/instanced/), and the buffer of their copies.
      copies?.setup(layout);
      ring = Array.from({ length: RING }, () => {
        const s = { vao: gl.createVertexArray(), buf: gl.createBuffer(), cap: tail + start };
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
        grow(s);
      }
      // Into the same floats every frame: a new array of some two million a frame was a pause of its own.
      if (floats.length < v.length) {
        floats = new Float32Array(v.length * 2);
      }
      floats.set(v.a.subarray(0, v.length));
      gl.bufferSubData(gl.ARRAY_BUFFER, tail, floats.subarray(0, v.length));
      // The pieces made since the last frame, to the store's buffer (made again with more room when the
      // store has grown, the pieces already there copied on the GPU).
      if (sent < filled) {
        if (roomy != stored.length) {
          regrow(s.vao);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, held);
        gl.bufferSubData(gl.ARRAY_BUFFER, sent * 4, stored.subarray(sent, filled));
        sent = filled;
        gl.bindBuffer(gl.ARRAY_BUFFER, B.frameBuf);
      }
      // The data made since the last frame, by whole rows of 2048 texels.
      if (read < used) {
        const row = TEXELS * 4;
        const need = Math.ceil(used / row);
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, flesh);
        if (need > rows) {
          // Room to grow, within the 2048 rows every WebGL2 allows (every skin and armour is some 1000).
          rows = Math.max(need, Math.min(need * 2, 2048));
          widen(Math.floor(read / row));
        }
        // Out of the store itself: a copy of the first rows was 58 MB to throw away. Only a last row
        // the store ends in the middle of is copied, to fill it up.
        const from = Math.floor(read / row);
        let part = data.subarray(from * row, need * row);
        if (part.length < (need - from) * row) {
          const whole = new Float32Array((need - from) * row);
          whole.set(part);
          part = whole;
        }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, from, TEXELS, need - from, gl.RGBA, gl.FLOAT, part);
        gl.activeTexture(gl.TEXTURE0);
        read = used;
      }
    },
  } as Buffers;
  return B;
};
