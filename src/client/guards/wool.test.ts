// The guards' wool (wool.ts): in the caves' program alone, on layers no other piece has, and the place on the cloth
// that its colour carries to the shader, fixed to it however he runs.
import { expect, it } from 'vitest';
import { CAVES } from '../../shared/caves/level';
import { MAPS } from '../../shared/maps';
import { fragAs } from '../../../test/shaders';
import { STRIDE, WALNUT, WEAVE, WOOL, WOOL_LINING, WOOL_SHADE } from '../mesh';
import type { ORIGIN } from '../render/store';
import type { Runner } from '../soldier/types';
import { cloth } from './cloth';
import { CLOTHS } from './data/cloth';
import { COLOR, LOOKS } from './data/look';
import { scarf, waist } from './trunk';
import { LAID, WOOL_GLSL } from './wool';
import { relief } from './relief';
import { BLACK } from './plate';
import { INWARD } from './scars';

it('is in the caves’ shader and in no other map’s', () => {
  expect(fragAs(CAVES, 'FLESH')).toContain(WOOL_GLSL);
  for (const def of Object.values(MAPS).filter(m => m.scenery !== 'caves')) {
    expect(fragAs(def, 'FLESH'), def.name).not.toContain(WOOL_GLSL);
  }
  expect(WOOL_GLSL).not.toMatch(/--|undefined|NaN/);
});

it('has layers of its own, its face’s apart from its lining’s', () => {
  expect(WOOL).toBeGreaterThan(WEAVE + 0.02);
  expect(WOOL_LINING).toBeGreaterThan(WOOL + WOOL_SHADE + 0.02);
  // Over -0.5 a layer is no longer lit as cloth.
  expect(WOOL_LINING + WOOL_SHADE).toBeLessThan(Math.min(-0.5, WALNUT) - 0.02);
});

/** The places [across, up, to the border] the vertices of the wool `v` carry. */
const places = (v: ArrayLike<number>, face = true) => {
  const c = face ? COLOR.purple : COLOR.lining;
  const [a, b] = face ? [WOOL, WOOL + WOOL_SHADE] : [WOOL_LINING, WOOL_LINING + WOOL_SHADE];
  const out: number[][] = [];
  for (let i = 0; i < v.length; i += STRIDE) {
    if (v[i + 8] >= a - 1e-6 && v[i + 8] <= b + 1e-6) {
      out.push([6, 7, 9].map((o, k) => (v[i + o] / c[k] - 1) / LAID));
    }
  }
  return out;
};

/** A skeleton of nothing but places, and a runner at the speed `vz`. */
const hung = (vz: number) => {
  const s = {
    pos: Array.from({ length: 40 }, (_, i) => [0, 1 + i / 100, 0] as typeof ORIGIN),
    rot: Array.from({ length: 40 }, () => [0, 0, 0, 1] as [number, number, number, number]),
  };
  const r = { t: 1, p: { vx: 0, vy: 0, vz, y: 0, down: 0 } } as unknown as Runner;
  return CLOTHS.chief.map(H => {
    const out: number[] = [];
    cloth(out, H, s, r, 3);
    return { H, out };
  });
};

it('carries its place on the cloth, the same standing and running', () => {
  const run = hung(-9);
  hung(0).forEach(({ H, out }, i) => {
    for (const face of [true, false]) {
      const p = places(out, face);
      expect(p.length).toBe(6 * H.cells[0] * H.cells[1]);
      expect(Math.max(...p.map(q => q[1]))).toBeCloseTo(H.long, 5);
      expect(Math.min(...p.map(q => q[1]))).toBeCloseTo(0, 5);
      expect(Math.max(...p.map(q => q[0]))).toBeCloseTo(H.half + H.flare, 5);
      expect(Math.min(...p.map(q => q[2]))).toBeCloseTo(0, 5);
      expect(places(run[i].out, face)).toEqual(p);
    }
  });
});

it('is on the scarf too, far from any border', () => {
  const v = scarf(3, LOOKS.guard);
  const p = [...places(v), ...places(v, false)];
  expect(p.length).toBe(v.length / STRIDE);
  expect(Math.min(...p.map(q => Math.min(q[1], q[2])))).toBeGreaterThan(0.5);
});

it('draws no dirt where a plate that goes all round goes on in another (the helmet’s back, 2026-12-30)', () => {
  const o: number[] = [];
  relief(o, {
    f: (u, y) => [Math.sin(u), y, Math.cos(u)],
    us: [0, 1, 2, 3, 4, 5, 2 * Math.PI],
    vs: [0, 0.1, 0.2],
    cell: () => BLACK,
    core: [0, 0.1, 0],
    closed: true,
    deep: 0,
  });
  for (const v of [o, waist(3, LOOKS.guard)]) {
    for (let i = 0; i < v.length; i += STRIDE) {
      expect((v[i + 9] / COLOR.plate[2] - 1) / INWARD).toBeGreaterThan(0.04);
    }
  }
});
