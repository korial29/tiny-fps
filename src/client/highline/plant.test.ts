import { describe, expect, it } from 'vitest';
import { HIGHLINE, ROOFTOPS } from '../../shared/map';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { town } from '../render/scene';
import { decor } from '../render/scenery/decor';
import { city } from '../render/level';
import { isPlant, plant } from './plant';
import { ZED } from './parts';
import { ARCH } from './surface/ids';

/** Highline's look, from its chunk. */
const look = await decor(HIGHLINE);

/** The ledges red's half writes with map.ts ladder() and under the viaduct, [min, max]; blue's are their twins. */
const LEDGES = [
  ...[6, 13, 20].map((x, k) => [
    [x, 19, 201],
    [x + 4, [21.2, 23.4, 25][k], 205],
  ]),
  [
    [18, 19, 152],
    [22, 21.2, 156],
  ],
  [
    [18, 19, 158],
    [22, 23.4, 162],
  ],
  [
    [23, 19, 160],
    [26, 25, 164],
  ],
  ...[33, 40, 47].map((x, k) => [
    [x, 19, 209],
    [x + 4, [21.2, 23.4, 25][k], 212],
  ]),
  ...[36, 54].map(x => [
    [x, 15, 135],
    [x + 4, 17.2, 138],
  ]),
  ...[6.5, 12.5, 18.5, 24.5].map((x, k) => [
    [x, 15, 129],
    [x + 4, [17.2, 19.4, 21.6, 23.8][k], 133],
  ]),
];
const key = (min: number[], max: number[]) => JSON.stringify([min, max]);

describe('plant', () => {
  it('dresses every ledge of the ladders and under the viaduct, both halves, and nothing else', () => {
    const want = new Set(
      LEDGES.flatMap(([min, max]) => [
        key(min, max),
        key([min[0], min[1], ZED - max[2]], [max[0], max[1], ZED - min[2]]),
      ]),
    );
    const got = HIGHLINE.brushes
      .filter(b => isPlant(b, HIGHLINE.floor))
      .map(b => key(b.min, b.max));
    expect(new Set(got)).toEqual(want);
    expect(got).toHaveLength(30);
  });

  it('draws the ledges cased: the lid on top and the casing on the sides, no tread', () => {
    const v = town(build(HIGHLINE), look);
    // Midtown's middle ledge against the Spire: x 40 to 44, z 209 to 212, top 23.4.
    const on = (i: number) => v[i] >= 40 && v[i] <= 44 && v[i + 2] >= 209 && v[i + 2] <= 212;
    const layers = new Set<number>();
    const lids = new Set<number>();
    for (let i = 0; i < v.length; i += STRIDE) {
      // Its face toward the forecourt, z = 209, facing -z.
      if (v[i] >= 40 && v[i] <= 44 && v[i + 2] == 209 && v[i + 5] < -0.9 && v[i + 1] < 23.3) {
        layers.add(v[i + 8]);
      }
      if (on(i) && Math.abs(v[i + 1] - 23.4) < 1e-6 && v[i + 4] > 0.9) {
        lids.add(v[i + 8]);
      }
    }
    expect(layers.has(ARCH.CASING)).toBe(true);
    expect(lids).toContain(ARCH.LID);
    expect(lids).not.toContain(ARCH.TREAD);
    expect(lids).not.toContain(ARCH.ROOF);
  });

  it('keeps the lids flat: nothing stands more than 5 cm over a ledge it dresses', () => {
    const w = build(HIGHLINE);
    const drawn = city(w);
    const v = plant(HIGHLINE.brushes, drawn.def.brushes, HIGHLINE.floor);
    expect(v.length).toBeGreaterThan(0);
    expect(v.length % (3 * STRIDE)).toBe(0);
    const ledges = HIGHLINE.brushes.filter(b => isPlant(b, HIGHLINE.floor));
    for (let i = 0; i < v.length; i += STRIDE) {
      const over = ledges.find(
        b =>
          v[i] >= b.min[0] - 0.1 &&
          v[i] <= b.max[0] + 0.1 &&
          v[i + 2] >= b.min[2] - 0.1 &&
          v[i + 2] <= b.max[2] + 0.1,
      );
      if (over) {
        expect(v[i + 1] - over.max[1]).toBeLessThanOrEqual(0.05);
      }
    }
  });

  it('cases nothing on another map', () => {
    const v = town(build(ROOFTOPS), look);
    const cased = v.filter((l, i) => i % STRIDE == 8 && (l == ARCH.CASING || l == ARCH.LID));
    expect(cased).toEqual([]);
  });
});
