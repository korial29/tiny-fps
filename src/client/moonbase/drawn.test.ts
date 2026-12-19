import { describe, expect, it } from 'vitest';
import { TEX } from '../../shared/types';
import { LAYERS, SIZE, textures } from '../render/textures';
import { drawnLayers } from './drawn';

const shared = textures();
const moon = drawnLayers();
const at = (px: Uint8ClampedArray, l: number, x: number, y: number) => {
  const o = (l * SIZE * SIZE + y * SIZE + x) * 4;
  return [px[o], px[o + 1], px[o + 2], px[o + 3]];
};

describe("the moon base's drawn strokes (2026-12-19)", () => {
  it('inks the hull’s and the panels’ seams brown, darker than the panel beside them', () => {
    for (const l of [TEX.HULL, TEX.CONCRETE]) {
      let dark = 0;
      for (let y = 20; y < 120; y += 4) {
        const [r, , b] = at(moon, l, SIZE / 2, y);
        dark += r < at(moon, l, SIZE / 2 + 12, y)[0] - 40 && r > b ? 1 : 0;
      }
      expect(dark).toBeGreaterThan(15);
    }
  });

  it('paints a warm stripe over the hull’s floor seam', () => {
    const [r, g, b] = at(moon, TEX.HULL, 30, 6);
    const [r0, g0, b0] = at(shared, TEX.HULL, 30, 6);
    expect(r - b).toBeGreaterThan(r0 - b0 + 30);
    expect(g).toBeLessThan(g0);
  });

  it('draws in colour only, on a copy: heights, the other layers and textures() stay as they were', () => {
    for (let l = 0; l < LAYERS; l++) {
      const drawn = l == TEX.HULL || l == TEX.CONCRETE;
      let same = true;
      for (let i = l * SIZE * SIZE * 4; i < (l + 1) * SIZE * SIZE * 4; i++) {
        if (moon[i] != shared[i] && (!drawn || i % 4 == 3)) {
          same = false;
        }
      }
      expect(same).toBe(true);
    }
    expect(moon).not.toBe(shared);
    expect(Buffer.compare(new Uint8Array(textures().buffer), new Uint8Array(shared.buffer))).toBe(
      0,
    );
  });

  it('tiles: the left column continues the right one on the drawn layers', () => {
    for (const l of [TEX.HULL, TEX.CONCRETE]) {
      let jump = 0;
      for (let y = 0; y < SIZE; y++) {
        jump += Math.abs(at(moon, l, 0, y)[0] - at(moon, l, SIZE - 1, y)[0]);
      }
      expect(jump / SIZE).toBeLessThan(40);
    }
  });
});
