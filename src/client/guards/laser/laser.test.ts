// The halberd's blades of energy: where they are, and that their pass costs nothing when no halberd is drawn.
import { beforeEach, describe, expect, it } from 'vitest';
import { ROOFTOPS } from '../../../shared/map';
import { build } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { HALBERD } from '../data/halberd';
import { light, lit } from './lit';
import { createLasers } from './pass';
import { FLOATS, bodies, cores } from './shape';

const reach = (v: number[], step: number, axis: number) => {
  const at = v.filter((_, i) => i % step === axis);
  return [Math.min(...at), Math.max(...at)];
};

/** A context that counts its draws and tells what is on. */
const fake = () => {
  const seen = { draws: 0, uses: 0, on: new Set<string>(), buffers: [] as number[][] };
  const own: Record<string, unknown> = {
    BLEND: 'blend',
    CULL_FACE: 'cull',
    enable: (k: string) => seen.on.add(k),
    disable: (k: string) => seen.on.delete(k),
    drawArrays: () => seen.draws++,
    useProgram: () => seen.uses++,
    drawBuffers: (b: number[]) => seen.buffers.push(b),
  };
  const gl = new Proxy(own, {
    get: (o, k: string) => o[k] ?? (/^[A-Z]/.test(k) ? 1 : () => ({})),
  });
  return { gl: gl as unknown as WebGL2RenderingContext, seen };
};
const EYE: Vec3 = [0, 1.6, 5];
const IDLE = [0, 0, 0, 1] as [number, number, number, number];

describe('the blades of energy', () => {
  it("fill the halberd's own outline: edge, point and beak", () => {
    const v = bodies();
    expect(v.every(Number.isFinite)).toBe(true);
    const [x, y] = [0, 1].map(a => reach(v, FLOATS, a));
    expect(x[0]).toBeCloseTo(HALBERD.hook[0].at(-1)![0], 3);
    expect(x[1]).toBeCloseTo(0.235, 2);
    expect(y[0]).toBeCloseTo(HALBERD.edge[0][1], 3);
    expect(y[1]).toBeCloseTo(HALBERD.point.at(-1)![0], 3);
    for (const [a, b] of cores()) {
      expect([...a, ...b].every(Number.isFinite)).toBe(true);
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.005);
    }
  });
});

describe('their pass', () => {
  beforeEach(() => void (lit.n = 0));
  const made = (layers: number) => {
    const { gl, seen } = fake();
    const pass = createLasers(gl, build(ROOFTOPS), { layers, art: undefined });
    pass.setup();
    const draw = () => {
      [seen.draws, seen.uses] = [0, 0];
      return pass.draw(new Float32Array(16), EYE, Array(9).fill(0), 1, false);
    };
    draw();
    return { seen, draw };
  };

  it('does nothing in a frame without a halberd, once its programs are warm', () => {
    const { seen, draw } = made(1);
    expect(draw()).toBe(false);
    expect([seen.draws, seen.uses]).toEqual([0, 0]);
  });

  it('draws each once, the furthest first, and leaves the states as they were', () => {
    const { seen, draw } = made(2);
    light([0, 0, 3], IDLE, 1);
    light([0, 0, -9], IDLE, 1);
    light([0, 0, 1], IDLE, 0);
    expect(draw()).toBe(true);
    // The body, the glow, and the glow into the G-buffer.
    expect(seen.draws).toBe(6);
    expect(lit.all[0].at[2]).toBe(-9);
    expect([...seen.on]).toEqual([]);
    expect(seen.buffers.at(-1)).toHaveLength(2);
    expect(draw()).toBe(false);
  });

  it('keeps to its store however many are lit', () => {
    for (let i = 0; i < 40; i++) {
      light([i, 0, 0], IDLE, 1);
    }
    expect(lit.n).toBe(lit.all.length);
  });
});
