// What the trenches wear (the user, 2027-01-02: "improve the ground textures, the mud", "no plain panels"): the floors the
// mud's own material, which runs out into the sand, and no cloth or sheet of one flat colour.
import { describe, expect, it } from 'vitest';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { TEX } from '../../../shared/types';
import { MUD_BAND, SAND } from '../../landfall/data';
import { shore } from '../../landfall/shore';
import { STRIDE } from '../../mesh';
import { SIZE } from '../../render/textures';
import { casemates } from '../casemate/index';
import { MUD_TEX, WEAR } from './data';
import { dug } from './mud';
import { trenches } from './index';
import { wear } from './panel-texture';
import { churn } from './soil-texture';

const MUD_LAYER = SAND - MUD_BAND;
const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
const drawn = points(trenches(BEACHHEAD.sun.dir).v);

describe('what the trenches wear', () => {
  it("is the mud's own material on the floors, run out into the sand's up a ramp, and never on the beach", () => {
    const mud = drawn.filter(p => p[8] < SAND && p[8] >= MUD_LAYER);
    const floor = mud.filter(p => p[4] > 0.9 && dug(p[0], p[2]) > 1.5);
    expect(floor.length).toBeGreaterThan(5000);
    expect(floor.every(p => Math.abs(p[8] - MUD_LAYER) < 1e-9)).toBe(true);
    // Some of it on its way to the sand.
    expect(mud.some(p => p[8] > MUD_LAYER + 0.001)).toBe(true);
    expect(points(shore(BEACHHEAD)).every(p => p[8] >= SAND)).toBe(true);
  });

  it('is cloth and sheets of their own layers, which nothing else there wears', () => {
    for (const l of [WEAR.cloth, WEAR.foot, WEAR.sheet]) {
      expect(drawn.filter(p => p[8] === l).length).toBeGreaterThan(1000);
    }
    const own: number[] = [WEAR.cloth, WEAR.foot, WEAR.sheet, MUD_TEX.layer];
    expect(new Set(own).size).toBe(4);
    expect(points(casemates()).some(p => own.includes(p[8]))).toBe(false);
  });

  it('is no flat colour, and leaves the other layers as they were', () => {
    const n = Object.keys(TEX).length;
    const px = wear(churn(new Uint8ClampedArray(SIZE * SIZE * 4 * n)));
    for (let l = 0; l < n; l++) {
      const red = Array.from({ length: SIZE * SIZE }, (_, i) => px[(l * SIZE * SIZE + i) * 4]);
      const mean = red.reduce((s, c) => s + c, 0) / red.length;
      const off = Math.sqrt(red.reduce((s, c) => s + (c - mean) ** 2, 0) / red.length);
      const painted = [WEAR.cloth, WEAR.foot, WEAR.sheet, MUD_TEX.layer].includes(l as never);
      expect(painted ? off > 12 : mean === 0).toBe(true);
    }
  });
});
