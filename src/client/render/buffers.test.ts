import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { Verts } from '../verts';
import { createBuffers, tailOf } from './buffers';
import { filled, mesh, stored } from './store';
import { ALTAR } from '../../shared/altar/level';
import { DEN } from '../../shared/den/level';
import { BOSS_TAIL, TAIL } from './constants';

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

// 2026-12-18: a crowd that grew the frame's vertices past a buffer's room had the level sent again
// from the CPU, its floats made anew: 70 to 80 ms of that frame on Landfall, for each of the three.
describe('the frame’s buffer', () => {
  it('grows with the level copied on the GPU, never sent again', () => {
    const { gl, calls } = fakeGl();
    const ground = Array.from({ length: 30 }, (_, i) => i);
    const B = createBuffers(gl, ground);
    B.setup();
    // Round the ring once (the store's pieces made so far sent with the first): the big frame below
    // takes the first slot again, and only the frame's buffer moves.
    B.upload(new Verts());
    const before = B.frameBuf;
    B.upload(new Verts());
    B.upload(new Verts());
    calls.length = 0;
    const v = new Verts();
    v.length = TAIL / 4 + 10;
    B.upload(v);
    const tail = ground.length * 4;
    const made = calls.filter(c => c[0] === 'bufferData');
    expect(made).toHaveLength(1);
    expect(made[0][2]).toBe(tail + v.length * 8);
    expect(calls.filter(c => c[0] === 'copyBufferSubData').map(c => c[5])).toEqual([tail]);
    const deleted = calls.filter(c => c[0] === 'deleteBuffer');
    expect(deleted).toHaveLength(1);
    expect(deleted[0][1]).toBe(before);
    expect(B.frameBuf).not.toBe(before);
    // Only the frame's vertices go from the CPU, after the level.
    const subs = calls.filter(c => c[0] === 'bufferSubData');
    expect(subs.map(c => c[2])).toEqual([tail]);
    expect(subs.map(c => (c[3] as Float32Array).length)).toEqual([v.length]);
    // The slot's vertex array reads the new buffer.
    const copied = calls.findIndex(c => c[0] === 'copyBufferSubData');
    expect(calls.slice(copied).some(c => c[0] === 'vertexAttribPointer')).toBe(true);
  });

  // 2026-12-25: in the Jarl's fist a frame is 1.4 M floats; the three buffers grew one after the
  // other and the next frame waited 25 ms on the GPU.
  it('has room from the start for a frame in the Jarl’s fist, in his den alone', () => {
    const { gl, calls } = fakeGl();
    expect(tailOf({ den: undefined })).toBe(TAIL);
    expect(tailOf(ALTAR)).toBe(BOSS_TAIL);
    const B = createBuffers(gl, [0, 0, 0], tailOf(DEN));
    B.setup();
    const made = calls.filter(c => c[0] === 'bufferData');
    expect(made.map(c => c[2])).toEqual([1, 2, 3].map(() => 12 + BOSS_TAIL));
    B.upload(new Verts());
    calls.length = 0;
    const v = new Verts();
    v.length = 1.45e6;
    v.room(0);
    for (let k = 0; k < 3; k++) {
      B.upload(v);
    }
    expect(calls.filter(c => c[0] === 'bufferData')).toEqual([]);
  });
});
