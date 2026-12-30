// The wear of the guards' plates (scars.ts): in the caves' programs of what is not the map alone, on layers no other
// piece has, and the distance to a plate's edge that its vertices carry to the shader.
import { expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { CAVES } from '../../shared/caves/level';
import { fragAs } from '../../../test/shaders';
import { GILT, GLOSS, MOTTLED, SCARRED, SCARRED_GILT, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { BLACK, GOLD } from './plate';
import { relief } from './relief';
import { COLOR } from './data/look';
import { BARE, INWARD, SCARS_GLSL } from './scars';

it('is in the caves’ shader and in no other map’s', () => {
  expect(fragAs(CAVES, 'FLESH')).toContain(SCARS_GLSL);
  for (const def of Object.values(MAPS).filter(m => m.scenery !== 'caves')) {
    expect(fragAs(def, 'FLESH'), def.name).not.toContain(SCARS_GLSL);
  }
  expect(SCARS_GLSL).toMatch(/^#ifdef FLESH\n/);
  expect(SCARS_GLSL).not.toMatch(/--|undefined|NaN/);
});

it('keeps the light of the layers it takes the place of, where its code is not', () => {
  // The bands of frag.ts: GLOSS's coat and highlight, GILT's reflection.
  expect(Math.abs(SCARRED - GLOSS)).toBeLessThan(0.02);
  expect(SCARRED).toBeLessThan(-1.1);
  expect(Math.abs(SCARRED_GILT - GILT)).toBeLessThan(0.02);
  // Out of reach of the test that finds them (0.001).
  expect(Math.abs(SCARRED - MOTTLED)).toBeGreaterThan(0.0015);
  expect(Math.abs(SCARRED_GILT - GILT)).toBeGreaterThan(0.0015);
});

/** A flat plate of the lines `us` by `vs`, gold under `foot`: each steel vertex's [u, v, distance it carries]. */
const plate = (us: number[], vs: number[], foot: number) => {
  const o: number[] = [];
  relief(o, {
    f: (u, v): Vec3 => [u, v, 0],
    us,
    vs,
    cell: (_u, v) => (v < foot ? GOLD : BLACK),
    core: [0, 0, 1],
    deep: 0.01,
  });
  const out: number[][] = [];
  for (let i = 0; i < o.length; i += STRIDE) {
    // Its face, not the walls round it.
    if (o[i + 8] === SCARRED && Math.abs(o[i + 5]) > 0.5) {
      out.push([o[i], o[i + 1], (o[i + 9] / COLOR.plate[2] - 1) / INWARD]);
    }
  }
  return out;
};

it('tells a plate’s vertices how far its edge is, a trim’s or its own', () => {
  const v = plate([0, 0.1, 0.2], [0, 0.02, 0.06, 0.12], 0.02);
  expect(v.length).toBe(24);
  for (const [x, y, d] of v) {
    expect(d).toBeCloseTo(Math.min(x, 0.2 - x, y - 0.02, 0.12 - y), 6);
  }
  expect(Math.max(...v.map(p => p[2]))).toBeCloseTo(0.04, 6);
});

it('leaves a plate one cell wide without dirt: no vertex of it is off its edge', () => {
  expect(plate([0, 0.2], [0, 0.02, 0.06], 0.02).map(p => +p[2].toFixed(6))).toEqual(
    Array(6).fill(BARE),
  );
});
