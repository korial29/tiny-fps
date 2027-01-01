import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { Verts } from '../verts';
import { createBuffers, tailOf } from './buffers';
import { PART, data, filled, mesh, stored, texelling, texels, used } from './store';
import { ALTAR } from '../../shared/altar/level';
import type { CavesDef } from '../../shared/caves/types';
import { BEACH } from '../../shared/beach';
import { BEACHHEAD } from '../../shared/beachhead/level';
import { DEN } from '../../shared/den/level';
import { REVOLT_ARENA } from '../../shared/revolt/arena';
import { REVOLT } from '../../shared/revolt/level';
import { BEACH_TAIL, BOSS_TAIL, CAVES_TAIL, REVOLT_TAIL, TAIL, TEXELS } from './constants';

/** A WebGL2 context that records its calls: a constant reads as its own name. */
const fakeGl = (float = true) => {
  const calls: [string, ...unknown[]][] = [];
  const gl = new Proxy({} as Record<string, unknown>, {
    get: (_, k: string) =>
      /^[A-Z]/.test(k)
        ? k
        : (...a: unknown[]) => {
            calls.push([k, ...a]);
            return k === 'getExtension' && !float
              ? null
              : k === 'getParameter'
                ? 'was bound'
                : { made: k };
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

// 2026-12-28: the first woman to join a match grew the texture, and all of it, 42 MB, went again.
describe('the store\u2019s data texture', () => {
  const ROW = TEXELS * 4;
  /** Sent once, then grown past its room: the calls of that frame, and the floats there were before and since. */
  const grown = (float: boolean) => {
    const { gl, calls } = fakeGl(float);
    const B = createBuffers(gl, [0, 0, 0]);
    B.setup();
    texels(new Float32Array(ROW * 3 + 40));
    B.upload(new Verts());
    const before = used;
    // Its room is twice the rows it had.
    texels(new Float32Array(Math.ceil(before / ROW) * ROW + ROW * 2));
    calls.length = 0;
    B.upload(new Verts());
    const named = (name: string) => calls.filter(c => c[0] === name);
    const floats = named('texSubImage2D').reduce((a, c) => a + (c[9] as Float32Array).length, 0);
    return { B, calls, named, floats, before };
  };

  it('grows with the rows already there copied on the GPU, the new ones alone sent', () => {
    const { calls, named, floats, before } = grown(true);
    const full = Math.floor(before / ROW);
    expect(named('copyTexSubImage2D').map(c => c.slice(7))).toEqual([[TEXELS, full]]);
    expect(named('texSubImage2D').map(c => c[4])).toEqual([full]);
    expect(floats).toBe((Math.ceil(used / ROW) - full) * ROW);
    // The framebuffer the frame had is bound again, and unit 0 active, unit 4 left with the new texture.
    expect(named('bindFramebuffer').at(-1)).toEqual([
      'bindFramebuffer',
      'READ_FRAMEBUFFER',
      'was bound',
    ]);
    expect(named('activeTexture').map(c => c[1])).toEqual(['TEXTURE4', 'TEXTURE0']);
    expect(named('deleteTexture')).toHaveLength(1);
    expect(named('bindTexture').at(-1)![2]).not.toBe(named('deleteTexture')[0][1]);
    const at = (name: string) => calls.findIndex(c => c[0] === name);
    expect(at('copyTexSubImage2D')).toBeLessThan(at('deleteTexture'));
  });

  it('sends all of it without float framebuffers, and on a restored context', () => {
    const whole = () => Math.ceil(used / ROW) * ROW;
    const without = grown(false);
    expect(without.named('copyTexSubImage2D')).toEqual([]);
    expect(without.floats).toBe(whole());
    const { B, calls } = grown(true);
    B.setup();
    calls.length = 0;
    B.upload(new Verts());
    const subs = calls.filter(c => c[0] === 'texSubImage2D');
    expect(subs.map(c => (c[9] as Float32Array).length)).toEqual([whole()]);
    expect(calls.some(c => c[0] === 'copyTexSubImage2D')).toBe(false);
  });

  it('takes a long block a part at a time, in one piece whatever is made in between', () => {
    const v = Float32Array.from({ length: PART * 2 + 8 }, (_, i) => i % 1000);
    const build = (between: () => void) => {
      const g = texelling(v);
      for (;;) {
        const had = used;
        const n = g.next();
        if (n.done) {
          return data.subarray(n.value * 4, n.value * 4 + v.length);
        }
        expect(used - had).toBeLessThanOrEqual(PART);
        between();
      }
    };
    const same = (a: Float32Array) => a.every((x, i) => x === v[i]);
    expect(same(build(() => {}))).toBe(true);
    let once = true;
    expect(same(build(() => void (once && texels([1, 2, 3, 4]), (once = false))))).toBe(true);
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
    // The caves' first fight copied their 266 MB level three times over (2026-12-29).
    expect(tailOf({ caves: {} as CavesDef })).toBe(CAVES_TAIL);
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

  // 2027-01-01: the Jarl's four guards at arm's length, a ninja among them, were up to 9.07 MB a frame: 8 MB of room grew.
  it('has room from the start for the Jarl’s guards up close', () => {
    const { gl, calls } = fakeGl();
    const B = createBuffers(gl, [0, 0, 0], tailOf(DEN));
    B.setup();
    B.upload(new Verts());
    calls.length = 0;
    const v = new Verts();
    // A quarter more than was seen.
    v.length = (1.25 * 9.07e6) / 4;
    v.room(0);
    for (let k = 0; k < 3; k++) {
      B.upload(v);
    }
    expect(calls.filter(c => c[0] === 'bufferData' || c[0] === 'copyBufferSubData')).toEqual([]);
  });

  // 2026-12-29: a close fight on Landfall sent over 4 MB; the 82 MB level was copied into each of the
  // three buffers made again, and a frame soon after waited for the GPU.
  it('has room from the start for a close fight on Landfall and its landing', () => {
    expect([tailOf(BEACH), tailOf(BEACHHEAD)]).toEqual([BEACH_TAIL, BEACH_TAIL]);
    // The insurgent city's too, 200 MB a copy (2027-01-01).
    expect([REVOLT, REVOLT_ARENA].map(tailOf)).toEqual([REVOLT_TAIL, REVOLT_TAIL]);
    const { gl, calls } = fakeGl();
    const B = createBuffers(gl, [0, 0, 0], tailOf(BEACH));
    B.setup();
    B.upload(new Verts());
    calls.length = 0;
    const v = new Verts();
    v.length = 4e6;
    v.room(0);
    for (let k = 0; k < 3; k++) {
      B.upload(v);
    }
    expect(calls.filter(c => c[0] === 'bufferData' || c[0] === 'copyBufferSubData')).toEqual([]);
  });
});
