import { describe, expect, it } from 'vitest';
import { CRACK, SEAM } from './data';
import { arc, chip, crack, dab, ink, inked, line, pack, rivets, stain, streak } from './stroke';

const sum = (w: Float32Array) => w.reduce((a, b) => a + b, 0);

describe('drawn strokes', () => {
  it('dabs keep the most ink a texel was given, wrapping round the tile', () => {
    const k = ink(16);
    dab(k, 0, 0, 1.5);
    dab(k, 0, 0, 1.5);
    expect(Math.max(...k.w)).toBe(1);
    // A dab on the corner reaches the three other corners.
    expect(k.w[15]).toBeGreaterThan(0);
    expect(k.w[15 * 16]).toBeGreaterThan(0);
    expect(k.w[15 * 16 + 15]).toBeGreaterThan(0);
  });

  it('draws a seam the tile long that meets itself where it wraps, swaying and never a ruler line', () => {
    const n = 256;
    const k = ink(n);
    line(k, 0, 100, n, 100, { ...SEAM, gap: 0 }, 5);
    // Each column holds ink near row 100, and the weighted row of the first and last columns agree.
    const centre = (i: number) => {
      let a = 0;
      let w = 0;
      for (let j = 90; j < 110; j++) {
        a += k.w[j * n + i] * j;
        w += k.w[j * n + i];
      }
      return a / w;
    };
    for (let i = 0; i < n; i += 8) {
      expect(Math.abs(centre(i) - 100.5)).toBeLessThan(SEAM.wobble + 1);
    }
    expect(Math.abs(centre(0) - centre(n - 1))).toBeLessThan(0.3);
    const rows = new Set(Array.from({ length: n }, (_, i) => Math.round(centre(i) * 4)));
    expect(rows.size).toBeGreaterThan(3);
  });

  it('lifts the pen off where the wave falls under its gap', () => {
    const n = 512;
    const k = ink(n);
    line(k, 0, 10, n, 10, { ...SEAM, gap: 0.4 }, 9);
    let gaps = 0;
    for (let i = 0; i < n; i++) {
      let col = 0;
      for (let j = 0; j < 20; j++) {
        col += k.w[j * n + i];
      }
      gaps += col === 0 ? 1 : 0;
    }
    expect(gaps).toBeGreaterThan(0);
    expect(gaps).toBeLessThan(n / 2);
  });

  it('sets rivets evenly along a row, as many as fit', () => {
    const n = 128;
    const k = ink(n);
    rivets(k, 0, 64, n, 64, 16, 1.5, 3);
    let dots = 0;
    for (let i = 1; i < n; i++) {
      if (k.w[64 * n + i] > 0.5 && k.w[64 * n + i - 1] <= 0.5) {
        dots++;
      }
    }
    expect(dots).toBe(8);
  });

  it('draws a crack thinner toward its tip, and a chip, sparse in the tile', () => {
    const n = 256;
    const k = ink(n);
    crack(k, 128, 128, 0, 80, CRACK, 11);
    const cracked = sum(k.w);
    expect(cracked).toBeGreaterThan(40);
    chip(k, 40, 40, 3, 13);
    expect(sum(k.w)).toBeGreaterThan(cracked + 10);
    expect(sum(k.w)).toBeLessThan(n * n * 0.01);
  });

  it('draws a dent’s rim on its circle, fuller in its middle than at its ends', () => {
    const n = 64;
    const k = ink(n);
    arc(k, 32, 32, 10, 0, Math.PI, { ...SEAM, wobble: 0, gap: 0 }, 17);
    // Ink on the circle over the centre, none at the centre or under it.
    expect(k.w[42 * n + 32]).toBeGreaterThan(0.5);
    expect(k.w[32 * n + 32]).toBe(0);
    expect(sum(k.w.subarray(0, 28 * n))).toBe(0);
    const ends = k.w[32 * n + 42] + k.w[32 * n + 21];
    expect(ends).toBeLessThan(2 * k.w[42 * n + 32]);
  });

  it('runs a streak from its start, fading and narrowing toward its end, never behind it', () => {
    const n = 128;
    const k = ink(n);
    streak(
      k,
      64,
      20,
      Math.PI / 2,
      60,
      6,
      { width: 2, weight: 0, wobble: 0.5, wave: 14, gap: 0 },
      19,
    );
    const row = (j: number) => sum(k.w.subarray(j * n, (j + 1) * n));
    expect(row(22)).toBeGreaterThan(2);
    expect(row(22)).toBeGreaterThan(row(50));
    expect(row(50)).toBeGreaterThan(row(76));
    // Nothing above its start, nor past its length.
    expect(sum(k.w.subarray(0, 17 * n))).toBe(0);
    expect(sum(k.w.subarray(84 * n))).toBe(0);
    // Drips side by side, of their own lengths: wider near its start than toward its end.
    const wide = (j: number) => k.w.subarray(j * n, (j + 1) * n).filter(w => w > 0.1).length;
    expect(wide(24)).toBeGreaterThan(5);
    expect(wide(24)).toBeGreaterThan(wide(60));
  });

  it('stains a layer’s colour by the ink, tinted by the texel, its alpha and other layers untouched', () => {
    const n = 4;
    const px = new Uint8ClampedArray(2 * n * n * 4).fill(200);
    const k = ink(n);
    k.w[5] = 1;
    k.w[6] = 0.5;
    stain(px, 1, k, 1, [60, 60, 60], 0.5, 0.5);
    const o = (n * n + 5) * 4;
    // Full ink: the colour halfway from 60 to the texel's 200 scaled by 0.5, so 80.
    expect([...px.subarray(o, o + 4)]).toEqual([80, 80, 80, 200]);
    expect(px[o + 4]).toBe(140);
    expect(px.subarray(0, n * n * 4).every(v => v == 200)).toBe(true);
    expect(px[(n * n + 4) * 4]).toBe(200);
  });

  it('mixes a channel toward the ink by the weight', () => {
    expect(inked(200, 0, 60)).toBe(200);
    expect(inked(200, 1, 60)).toBe(60);
    expect(inked(200, 0.5, 60)).toBe(130);
  });

  it('packs inks into the channels of an RGBA byte tile, held within 0 to 255', () => {
    const a = ink(4);
    const b = ink(4);
    a.w[0] = 1;
    a.w[1] = 0.5;
    b.w[2] = 1.7;
    const px = pack([a, b]);
    expect(px.length).toBe(64);
    expect([px[0], px[4], px[9], px[3], px[2]]).toEqual([255, 128, 255, 0, 0]);
  });
});
