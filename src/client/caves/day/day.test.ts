import { describe, expect, it } from 'vitest';
import { HALLS } from '../../../shared/caves/map.data';
import { CAVES } from '../../../shared/caves/level';
import { spanAt } from '../../../shared/caves/layout';
import { motes } from '../dive/motes';
import { edgesFrag } from '../../render/pixel/edges';
import type { Lamp } from '../light';
import { CAVES_SHADER } from '../rock/glsl';
import { FLY, SHAFTS } from './data';
import { fliesOf } from './flies';
import { EXPOSED, SUN_GLSL, SUN_LIT, beams } from './rays';

describe("the caves' sun", () => {
  it("leans every shaft the sun's way, its pool on the ground of its hall", () => {
    const { dir } = CAVES.sun;
    SHAFTS.forEach(({ mouth, foot, lean }, i) => {
      expect(lean).toEqual([dir[0] / dir[1], dir[2] / dir[1]]);
      const x = mouth[0] + lean[0] * (foot - mouth[1]);
      const z = mouth[2] + lean[1] * (foot - mouth[1]);
      const hall =
        Object.values(HALLS)[
          [...Object.keys(HALLS)].indexOf(['pit', 'shaft', 'sump', 'drowned', 'well'][i])
        ];
      expect(Math.hypot((x - hall.at[0]) / hall.r[0], (z - hall.at[1]) / hall.r[1])).toBeLessThan(
        1,
      );
      // A mound may stand there.
      expect([1, 2, 3, 4].some(h => spanAt(x, foot + h, z))).toBe(true);
    });
  });
  it('brings its beams and its mask with no trap for the compiler', () => {
    for (const s of [SUN_GLSL, SUN_LIT, EXPOSED, beams(true), beams(false)]) {
      expect(s).not.toMatch(/--|\+\+|NaN|undefined|for\(/);
      expect(s.split('(').length).toBe(s.split(')').length);
    }
    expect(CAVES_SHADER.glsl!.lit).toContain(SUN_LIT);
    // The lamps' ceiling, on the rock and on who stands by it alike.
    expect(CAVES_SHADER.glsl!.reflect).toContain(`#if defined(CAVE)||defined(DEN)\n${EXPOSED}`);
  });
});

describe('the lights in the air', () => {
  const at: Lamp['at'] = [-18, 1.5, 46];
  const lamp = {
    at,
    foot: [-18, 0, 46],
    out: [0, 1, 0],
    glow: { kind: 'moss' },
  } as unknown as Lamp;
  it('keeps each cube whole in the open air, its middle in the normal', () => {
    const v = fliesOf([lamp]);
    expect(v.length % 360).toBe(0);
    expect(v.length).toBeGreaterThan(0);
    expect(v.every(Number.isFinite)).toBe(true);
    for (let i = 0; i < v.length; i += 10) {
      expect(v[i + 8]).toBe(FLY.layer);
      expect(Math.abs(v[i] - v[i + 3])).toBeCloseTo(FLY.half);
      expect(spanAt(v[i], v[i + 1], v[i + 2])).toBeTruthy();
    }
  });
  it('stay few: a couple by a glow, a pinch of dust a beam', () => {
    const dust = SHAFTS.reduce((n, s) => n + s.dust, 0);
    expect(fliesOf([lamp]).length / 360).toBeLessThanOrEqual(dust + FLY.each + motes().length);
  });
});

it('takes the steps off the occlusion of this map alone', () => {
  expect(CAVES_SHADER.evenShade).toBe(true);
  expect(edgesFrag()).toContain('ao=floor(ao*');
  expect(edgesFrag(undefined, 1, true)).not.toContain('ao=floor(ao*');
});
