import { describe, expect, it } from 'vitest';
import { TEX } from '../../shared/types';
import { LAYERS, SIZE, textures } from '../render/textures';
import { drawnLayers } from './drawn';

const shared = textures();
const beach = drawnLayers();
const DRAWN: number[] = [TEX.METAL, TEX.STEEL, TEX.WOOD];
const at = (px: Uint8ClampedArray, l: number, x: number, y: number) => {
  const o = (l * SIZE * SIZE + y * SIZE + x) * 4;
  return [px[o], px[o + 1], px[o + 2], px[o + 3]];
};
/** How many texels of layer l the beach drew darker by over d in red. */
const darker = (l: number, d: number) => {
  let n = 0;
  for (let t = 0; t < SIZE * SIZE; t++) {
    n += shared[(l * SIZE * SIZE + t) * 4] - beach[(l * SIZE * SIZE + t) * 4] > d ? 1 : 0;
  }
  return n;
};

describe("Landfall's drawn strokes (2026-12-19)", () => {
  it('rivets the plates beside their seams, brown', () => {
    let dots = 0;
    for (let y = 0; y < SIZE; y++) {
      const [r, , b] = at(beach, TEX.METAL, Math.round(SIZE / 2 + 3.2), y);
      dots +=
        r < at(shared, TEX.METAL, Math.round(SIZE / 2 + 3.2), y)[0] - 30 && r > b - 30 ? 1 : 0;
    }
    expect(dots).toBeGreaterThan(8);
  });

  it('runs rust down the metal: redder than the metal it lies on', () => {
    for (const l of [TEX.METAL, TEX.STEEL]) {
      let rusty = 0;
      for (let t = 0; t < SIZE * SIZE; t++) {
        const o = (l * SIZE * SIZE + t) * 4;
        rusty += beach[o] - beach[o + 2] > shared[o] - shared[o + 2] + 30 ? 1 : 0;
      }
      expect(rusty).toBeGreaterThan(20);
      expect(rusty).toBeLessThan(SIZE * SIZE * 0.05);
    }
  });

  it('draws the wood’s grain and knots sparsely: a few hundred texels of the tile, never a noise', () => {
    expect(darker(TEX.WOOD, 30)).toBeGreaterThan(200);
    expect(darker(TEX.WOOD, 30)).toBeLessThan(SIZE * SIZE * 0.08);
    expect(darker(TEX.STEEL, 30)).toBeLessThan(SIZE * SIZE * 0.08);
  });

  it('draws in colour only, on a copy: heights, the other layers and textures() stay as they were', () => {
    for (let l = 0; l < LAYERS; l++) {
      const drawn = DRAWN.includes(l);
      let same = true;
      for (let i = l * SIZE * SIZE * 4; i < (l + 1) * SIZE * SIZE * 4; i++) {
        if (beach[i] != shared[i] && (!drawn || i % 4 == 3)) {
          same = false;
        }
      }
      expect(same).toBe(true);
    }
    expect(beach).not.toBe(shared);
    expect(textures()).toBe(shared);
  });

  it('tiles: the left column continues the right one, the top row the bottom one', () => {
    for (const l of DRAWN) {
      let jump = 0;
      let base = 0;
      for (let i = 0; i < SIZE; i++) {
        jump += Math.abs(at(beach, l, 0, i)[0] - at(beach, l, SIZE - 1, i)[0]);
        jump += Math.abs(at(beach, l, i, 0)[0] - at(beach, l, i, SIZE - 1)[0]);
        base += Math.abs(at(shared, l, 0, i)[0] - at(shared, l, SIZE - 1, i)[0]);
        base += Math.abs(at(shared, l, i, 0)[0] - at(shared, l, i, SIZE - 1)[0]);
      }
      expect(jump / SIZE).toBeLessThan(base / SIZE + 20);
    }
  });
});
