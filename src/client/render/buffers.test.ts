import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { Verts } from '../verts';
import { createBuffers } from './buffers';
import { filled, mesh, stored } from './store';

/** A WebGL2 context that records its calls: a constant reads as its own name. */
const fakeGl = () => {
  const calls: [string, ...unknown[]][] = [];
  const gl = new Proxy({} as Record<string, unknown>, {
    get: (_, k: string) =>
      /^[A-Z]/.test(k)
        ? k
        : (...a: unknown[]) => {
            calls.push([k, ...a]);
            return { made: k };
          },
  });
  return { gl: gl as unknown as WebGL2RenderingContext, calls };
};

/** A piece of `n` vertices made into the store under a key of its own. */
const piece = (key: string, n: number) =>
  mesh(key, o => {
    for (let i = 0; i < n * STRIDE; i++) {
      o.push(i % 7);
    }
  });

// 2026-12-17: a piece made in a match that grew the store had the whole store sent again (some
// 86 MB in a match), 25 ms and more of that frame.
describe('the store’s buffer', () => {
  it('sends only the new pieces when the store grows, the old ones copied on the GPU', () => {
    const { gl, calls } = fakeGl();
    const B = createBuffers(gl, [0, 0, 0]);
    B.setup();
    piece('buffers test a', 100);
    B.upload(new Verts());
    const sent = filled;
    calls.length = 0;
    const room = stored.length;
    // Past the store's room: it grows.
    piece('buffers test b', Math.ceil(room / STRIDE) + 1);
    expect(stored.length).toBeGreaterThan(room);
    B.upload(new Verts());
    const sizes = (name: string) =>
      calls.filter(c => c[0] === name).map(c => c[c.length - (name === 'bufferData' ? 2 : 1)]);
    // The new buffer is made with room, never filled with the whole store.
    expect(sizes('bufferData')).toEqual([stored.byteLength]);
    expect(calls.filter(c => c[0] === 'copyBufferSubData').map(c => c[5])).toEqual([sent * 4]);
    const subs = calls.filter(c => c[0] === 'bufferSubData').map(c => c[3] as Float32Array);
    // The frame's vertices (none here) and the new piece: nothing of what was there before.
    expect(subs.reduce((a, s) => a + s.length, 0)).toBe(filled - sent);
  });
});
