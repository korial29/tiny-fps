import { describe, expect, it } from 'vitest';
import { ASHLAR } from './ruins/data';
import { INK_BLOCKS, INK_COURSES, INK_TILE } from './data';
import { ashlar, drawnInk, iron, weathering } from './drawn';
import { MATTER } from './glsl';

const BX = INK_TILE / INK_BLOCKS;
const CY = INK_TILE / INK_COURSES;
const mean = (w: Float32Array) => w.reduce((a, b) => a + b, 0) / w.length;

describe("Seraphfall's drawn strokes (2026-12-19)", () => {
  const stone = ashlar(31);

  it('inks the ashlar along its joints, as glsl.ts lays them, and sparsely inside its blocks', () => {
    // A row just over a course's bed, and a column just right of a block's head: ink along most of them.
    let bed = 0;
    let head = 0;
    for (let i = 0; i < INK_TILE; i++) {
      bed += stone.w[(5 * CY + 1) * INK_TILE + i] > 0.3 ? 1 : 0;
      head += stone.w[i * INK_TILE + 7 * BX + 1] > 0.3 ? 1 : 0;
    }
    expect(bed / INK_TILE).toBeGreaterThan(0.6);
    expect(head / INK_TILE).toBeGreaterThan(0.5);
    // A block's middle stays mostly bare: never a dense noise.
    let inside = 0;
    let n = 0;
    for (let j = 0; j < INK_COURSES; j++) {
      for (let i = 0; i < INK_BLOCKS; i++) {
        for (let y = 8; y < CY - 8; y++) {
          for (let x = 8; x < BX - 8; x++) {
            inside += stone.w[(j * CY + y) * INK_TILE + i * BX + x];
            n++;
          }
        }
      }
    }
    expect(inside / n).toBeGreaterThan(0.002);
    expect(inside / n).toBeLessThan(0.06);
  });

  it('keeps the tile as glsl.ts reads it: the ashlar of ruins/data.ts, unit 10 sampled by lod', () => {
    // Its mip level by the texels a metre up the courses.
    expect(MATTER).toContain(`log2(pw*${(INK_TILE / INK_COURSES / ASHLAR.h).toFixed(1)})`);
    expect(MATTER).toContain('uniform sampler2D Ik;');
    expect(MATTER).toContain(`cu/${INK_BLOCKS}.,cy/${INK_COURSES}.`);
  });

  it('weathers the blocks and the iron sparsely, and runs rust down', () => {
    for (const w of [weathering(53).w, iron(77).scratches.w, iron(77).rust.w]) {
      expect(mean(w)).toBeGreaterThan(0.001);
      expect(mean(w)).toBeLessThan(0.05);
    }
    // A drip is heaviest at its top and fades as it runs down (toward -y).
    const { rust } = iron(77);
    let top = 0;
    let foot = 0;
    for (let y = 1; y < INK_TILE - 1; y++) {
      for (let x = 0; x < INK_TILE; x++) {
        const w = rust.w[y * INK_TILE + x];
        const below = rust.w[(y - 1) * INK_TILE + x];
        top += w > 0.5 && below > 0 ? 1 : 0;
        foot += w > 0 && w < 0.2 ? 1 : 0;
      }
    }
    expect(top).toBeGreaterThan(100);
    expect(foot).toBeGreaterThan(100);
  });

  it('packs the four inks into one RGBA tile, the same every load', () => {
    const a = drawnInk();
    expect(a.length).toBe(INK_TILE * INK_TILE * 4);
    expect(drawnInk()).toEqual(a);
  });
});
