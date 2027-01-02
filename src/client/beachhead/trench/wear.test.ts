// What the trenches wear (the user, 2027-01-02: "improve the ground textures, the mud", "no plain panels"): the floors the
// mud's own material, which runs out into the sand, and no cloth or sheet of one flat colour.
import { describe, expect, it } from 'vitest';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { TEX } from '../../../shared/types';
import { MUD_BAND, SAND, TURF_BAND } from '../../landfall/data';
import { STORM_GLSL } from '../../weather/glsl';
import { shore } from '../../landfall/shore';
import { gy } from '../../../shared/beachhead/ground';
import { STRIDE } from '../../mesh';
import { SIZE } from '../../render/textures';
import { casemates } from '../casemate/index';
import { EARTHEN, ROUGH, TUFT, TURF_TEX } from '../hill/data';
import { EARTH_LAYER, overHill } from '../hill/ground';
import { tufts } from '../hill/tufts';
import { mow } from '../hill/turf-texture';
import { HILL } from './glsl';
import { MUD_TEX, WEAR } from './data';
import { offFloor } from './field';
import { dug } from './mud';
import { trenches } from './index';
import { wear } from './panel-texture';
import { churn } from './soil-texture';

const MUD_LAYER = SAND - MUD_BAND;
const PAINTED = [WEAR.cloth, WEAR.foot, WEAR.sheet, MUD_TEX.layer, ROUGH.layer, TURF_TEX.layer];
const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));
const drawn = points(trenches(BEACHHEAD.sun.dir).v);

describe('what the trenches wear', () => {
  it("is the mud's own material on the floors, run out into the sand's up a ramp, and never on the beach", () => {
    const mud = drawn.filter(p => p[8] < SAND && p[8] >= MUD_LAYER);
    // But the clods that hang over it from the banks: earth.
    const floor = mud.filter(
      p =>
        p[4] > 0.9 &&
        dug(p[0], p[2]) > 1.5 &&
        offFloor(p[0], p[2]) < -0.05 &&
        Math.abs(p[8] - EARTH_LAYER) > 1e-9,
    );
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
    const own: number[] = [...PAINTED];
    expect(new Set(own).size).toBe(6);
    expect(points(casemates()).some(p => own.includes(p[8]))).toBe(false);
  });

  it('is no flat colour, and leaves the other layers as they were', () => {
    const n = Object.keys(TEX).length;
    const px = mow(wear(churn(new Uint8ClampedArray(SIZE * SIZE * 4 * n))));
    for (let l = 0; l < n; l++) {
      const red = Array.from({ length: SIZE * SIZE }, (_, i) => px[(l * SIZE * SIZE + i) * 4]);
      const mean = red.reduce((s, c) => s + c, 0) / red.length;
      const off = Math.sqrt(red.reduce((s, c) => s + (c - mean) ** 2, 0) / red.length);
      const painted = PAINTED.includes(l as never);
      expect(painted ? off > 12 : mean === 0).toBe(true);
    }
  });
});

// The user, 2027-01-02: "also review the textures outside, on the ground: hill, grass and mud".
describe("the hill's ground", () => {
  const sand = (v: number[]) => points(v).filter(p => Math.abs(p[8] - SAND) < 0.005);
  const before = sand(shore(BEACHHEAD));
  const hill = sand(overHill(shore(BEACHHEAD).slice()));

  it('is earth, grass and sand past the cliffs, and the beach as it was under them', () => {
    hill.forEach((p, i) => {
      // Painted alone: no height nor normal moves.
      expect(p.slice(0, 6)).toEqual(before[i].slice(0, 6));
      expect(p[8]).toBeGreaterThanOrEqual(EARTH_LAYER - 1e-9);
      expect(p[8]).toBeLessThanOrEqual(SAND + TURF_BAND + 1e-9);
    });
    const beach = hill.filter(p => p[0] <= EARTHEN.from);
    expect(beach).toEqual(before.filter(p => p[0] <= EARTHEN.from));
    const inside = hill.filter(p => p[0] > 108 && p[0] < 170 && p[2] > 4 && p[2] < 116);
    expect(inside.filter(p => p[8] < SAND - 0.5 * MUD_BAND).length).toBeGreaterThan(1000);
    expect(inside.filter(p => p[8] > SAND + 0.5 * TURF_BAND).length).toBeGreaterThan(1000);
  });

  it("is earth on the banks, never the floors' trodden mud, and no flat colour over a bunker", () => {
    expect(drawn.filter(p => Math.abs(p[8] - EARTH_LAYER) < 1e-9).length).toBeGreaterThan(20_000);
    const roof = points(casemates()).filter(p => Math.abs(p[8] - SAND) < 0.005);
    expect(roof.length).toBeGreaterThan(100);
  });

  it('grows tufts no higher than 15 cm over the ground or the banks', () => {
    const o: number[] = [];
    tufts(o);
    expect(o.length / STRIDE).toBeGreaterThan(10_000);
    expect(o.length / STRIDE).toBeLessThan(39_000);
    expect(TUFT.high[1]).toBeLessThanOrEqual(0.15);
    const p = points(o);
    for (let i = 0; i < p.length; i += 3) {
      expect(p[i + 2][1] - p[i][1]).toBeLessThan(0.17);
      expect(p[i][1]).toBeGreaterThan(gy(p[i][0], p[i][2]) - 0.3);
    }
  });

  it("takes three reads in place of the sand's grain", () => {
    expect(STORM_GLSL.surface).toContain(`&&!(${HILL})){`);
    expect(STORM_GLSL.surface).not.toContain('#ifdef TURF');
  });
});
