import { describe, expect, it } from 'vitest';
import { diffPercent } from './diff.mjs';
import { encodeGif, lzw, planGif } from './gif.mjs';
import { blank, decodePng, encodePng, resize } from './png.mjs';
import { parseSet } from './run.mjs';

const noise = (w, h) => {
  const img = blank(w, h);
  for (let i = 0; i < w * h; i++) {
    img.data.set([(i * 7) & 255, (i * 13) & 255, (i * 29) & 255, 255], i * 4);
  }
  return img;
};

describe('png', () => {
  it('round-trips an image', () => {
    const img = noise(37, 11);
    const back = decodePng(encodePng(img));
    expect([back.w, back.h]).toEqual([37, 11]);
    expect(Buffer.from(back.data).equals(Buffer.from(img.data))).toBe(true);
  });
  it('averages when it shrinks', () => {
    const img = blank(4, 4, [200, 100, 0]);
    expect([...resize(img, 2, 2).data.subarray(0, 4)]).toEqual([200, 100, 0, 255]);
  });
});

describe('diff', () => {
  it('counts the pixels that moved past the threshold', () => {
    const a = blank(10, 10, [10, 10, 10]);
    const b = blank(10, 10, [10, 10, 10]);
    expect(diffPercent(a, b)).toBe(0);
    for (let i = 0; i < 25; i++) {
      b.data[i * 4] = 200;
    }
    expect(diffPercent(a, b)).toBe(25);
    expect(diffPercent(a, b, 250)).toBe(0);
    expect(diffPercent(a, blank(5, 5))).toBe(100);
  });
});

// A reference LZW decoder, to prove the encoder's output reads back.
const unlzw = (blocks, count) => {
  const data = [];
  for (let i = 0; i < blocks.length; i += blocks[i] + 1) {
    data.push(...blocks.slice(i + 1, i + 1 + blocks[i]));
  }
  let [pos, size, next] = [0, 9, 258];
  let table = [];
  const read = () => {
    let v = 0;
    for (let b = 0; b < size; b++, pos++) {
      v |= ((data[pos >> 3] >> (pos & 7)) & 1) << b;
    }
    return v;
  };
  const out = [];
  let prev;
  for (;;) {
    const code = read();
    if (code === 256) {
      [size, next, table, prev] = [9, 258, [], undefined];
    } else if (code === 257 || out.length >= count) {
      return out;
    } else {
      const entry = code < 256 ? [code] : (table[code] ?? [...prev, prev[0]]);
      out.push(...entry);
      if (prev) {
        table[next++] = [...prev, entry[0]];
        if (next === 1 << size && size < 12) {
          size++;
        }
      }
      prev = entry;
    }
  }
};

describe('gif', () => {
  it('writes a header, one block per frame and a trailer', () => {
    const frames = [noise(16, 8), blank(16, 8, [255, 0, 0])];
    const gif = encodeGif(frames, [5, 7]);
    expect(gif.toString('latin1', 0, 6)).toBe('GIF89a');
    expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([16, 8]);
    expect(gif.at(-1)).toBe(0x3b);
    expect(
      [...gif].filter((b, i) => b === 0x21 && gif[i + 1] === 0xf9).length,
    ).toBeGreaterThanOrEqual(2);
  });
  it('compresses so that a long run reads back, past a table reset', () => {
    const idx = Uint8Array.from({ length: 20000 }, (_, i) => (i * i * 31 + (i >> 5)) & 255);
    expect(unlzw([...lzw(idx)], idx.length)).toEqual([...idx]);
    const flat = new Uint8Array(5000).fill(3);
    expect(unlzw([...lzw(flat)], flat.length)).toEqual([...flat]);
  });
  it('plans real speed at 50 fps and a quarter speed whole', () => {
    const real = planGif(60, 60, 1);
    expect(real).toHaveLength(50);
    expect(real.every(p => p.delay === 2)).toBe(true);
    const slow = planGif(30, 60, 0.25);
    expect(slow).toHaveLength(30);
    expect(slow.reduce((n, p) => n + p.delay, 0)).toBe(200);
  });
});

describe('run', () => {
  it('parses PlayerState overrides', () => {
    expect(parseSet('wield:1,railed:true,ammo:10')).toEqual({ wield: 1, railed: true, ammo: 10 });
  });
});
