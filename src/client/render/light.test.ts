import { describe, expect, it } from 'vitest';
import { ROOFTOPS } from '../../shared/map';
import { forward } from '../../shared/physics';
import { ROVER } from '../../shared/rover/constants';
import type { Light } from '../lights';
import {
  SHADOW,
  SUN_AHEAD,
  SUN_AREA,
  SUN_DEPTH,
  daylight,
  lightProj,
  project,
  sunAt,
  sunProj,
} from '../render';
import { SKY, worldOf, spot } from '../../../test/render';

describe('sunProj', () => {
  const dir = [0.6, 0.6, 0.529] as [number, number, number];
  const eye = [10.3, 1.6, -4.1] as [number, number, number];
  const apply = (m: Float32Array, [x, y, z]: number[]) =>
    [0, 1, 2].map(r => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
  /** The sun's axes in the matrix rows: right, up, and the direction it looks along. */
  const rows = (m: Float32Array) => [0, 1, 2].map(r => [m[r], m[4 + r], m[8 + r]]);
  const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

  it('looks along the direction away from the sun, orthogonally, with unit axes', () => {
    const m = sunProj(dir, eye);
    const [r, u, f] = rows(m).map((v, i) =>
      v.map(c => c * [SUN_AREA / 2, SUN_AREA / 2, SUN_DEPTH][i]),
    );
    expect(f.map(c => -c)).toEqual(dir.map(c => expect.closeTo(c, 5)));
    expect(dot(r, u)).toBeCloseTo(0);
    expect(dot(r, f)).toBeCloseTo(0);
    expect(dot(u, f)).toBeCloseTo(0);
    expect(Math.hypot(...r)).toBeCloseTo(1);
    expect(Math.hypot(...u)).toBeCloseTo(1);
    // Right is horizontal, up leans toward the sky.
    expect(r[1]).toBeCloseTo(0);
    expect(u[1]).toBeGreaterThan(0);
  });

  it('covers SUN_AREA metres around the eye, to SUN_DEPTH either side of it', () => {
    const m = sunProj(dir, eye);
    const [r, u, f] = rows(m).map(v => v.map(c => c / Math.hypot(...v)));
    const edge = (axis: number[], k: number) => eye.map((c, i) => c + axis[i] * k);
    const [rx] = apply(m, edge(r, SUN_AREA / 2));
    const [lx] = apply(m, edge(r, -SUN_AREA / 2));
    const [, uy] = apply(m, edge(u, SUN_AREA / 2));
    const [, , nz] = apply(m, edge(f, -SUN_DEPTH));
    const [, , fz] = apply(m, edge(f, SUN_DEPTH));
    // The eye is within a texel of the middle, the edges within a texel of +-1.
    const texel = 2 / SHADOW;
    expect(Math.abs(rx - 1)).toBeLessThanOrEqual(texel * 1.01);
    expect(Math.abs(lx + 1)).toBeLessThanOrEqual(texel * 1.01);
    expect(Math.abs(uy - 1)).toBeLessThanOrEqual(texel * 1.01);
    expect(nz).toBeCloseTo(-1);
    expect(fz).toBeCloseTo(1);
    const [cx, cy, cz] = apply(m, eye);
    expect(Math.abs(cx)).toBeLessThanOrEqual(texel);
    expect(Math.abs(cy)).toBeLessThanOrEqual(texel);
    expect(cz).toBeCloseTo(0);
  });

  it('is orthographic: w stays 1, so a point far off to the side keeps its scale', () => {
    const m = sunProj(dir, eye);
    expect([m[3], m[7], m[11], m[15]]).toEqual([0, 0, 0, 1]);
  });

  it('snaps its window to the texels of the map along its own axes', () => {
    const [r, u] = rows(sunProj(dir, eye)).map(v => v.map(c => c / Math.hypot(...v)));
    const texel = SUN_AREA / SHADOW;
    // The window's centre, in the sun's right and up axes, is a whole number of texels.
    for (const e of [eye, [0, 0, 0], [-33.7, 9, 120.2]] as (typeof eye)[]) {
      const m = sunProj(dir, e);
      for (const [axis, at] of [
        [r, 12],
        [u, 13],
      ] as const) {
        const centre = (-m[at] * SUN_AREA) / 2;
        expect(centre / texel).toBeCloseTo(Math.round(centre / texel), 3);
        expect(Math.abs(centre - dot(axis, e))).toBeLessThanOrEqual(texel / 2 + 1e-4);
      }
    }
  });

  it('holds still while the eye moves less than a texel, and steps a whole texel at a time', () => {
    const texel = SUN_AREA / SHADOW;
    const [r] = rows(sunProj(dir, eye)).map(v => v.map(c => c / Math.hypot(...v)));
    // From the middle of a texel.
    const off = (Math.round(dot(r, eye) / texel) + 0.1) * texel - dot(r, eye);
    const mid = eye.map((c, i) => c + r[i] * off) as typeof eye;
    const base = sunProj(dir, mid);
    // Sliding the eye along the window's right axis by a quarter texel changes nothing...
    const near = mid.map((c, i) => c + r[i] * texel * 0.2) as typeof eye;
    expect(Array.from(sunProj(dir, near))).toEqual(Array.from(base));
    // ... and by two texels moves the window by exactly two texels.
    const far = mid.map((c, i) => c + r[i] * texel * 2) as typeof eye;
    const moved = sunProj(dir, far);
    expect((base[12] - moved[12]) / (2 / SHADOW)).toBeCloseTo(2, 2);
  });

  it('handles a sun straight overhead', () => {
    const m = sunProj([0, 1, 0], eye);
    expect(Array.from(m).every(Number.isFinite)).toBe(true);
    expect(rows(m)[2].map(c => Math.round(c * SUN_DEPTH) + 0)).toEqual([0, -1, 0]);
  });
});

describe('daylight', () => {
  const def = worldOf([]).def;
  const [up, side, down, zenith, horizon] = daylight(def);

  it('ends with the sky colours the shader paints', () => {
    expect([zenith, horizon]).toEqual(SKY);
  });

  it('lights the sides and the sky above well, and what bounces up from below least', () => {
    const lum = (c: number[]) => c[0] + c[1] + c[2];
    expect(lum(up)).toBeGreaterThan(lum(down));
    expect(lum(side)).toBeGreaterThan(lum(down));
    expect(lum(down)).toBeGreaterThan(0);
  });

  it('takes its colour from the sky: bluer above than below', () => {
    expect(up[2]).toBeGreaterThan(up[0]);
    expect(up[2] / up[0]).toBeGreaterThan(down[2] / down[0]);
  });

  it('leans blue in the shade: the sky above lights the roofs bluer than grey, and not as dark as a night', () => {
    const [r, g, b] = daylight(ROOFTOPS)[0];
    expect(b / r).toBeGreaterThan(1.3);
    expect(b).toBeGreaterThan(g);
    expect(b).toBeGreaterThan(0.45);
  });

  it('keeps a shadow well under the sun but well above black', () => {
    const lum = (c: number[]) => (c[0] + c[1] + c[2]) / 3;
    expect(lum(up)).toBeGreaterThan(0.3);
    expect(lum(up)).toBeLessThan(1);
  });
});

describe('lightProj', () => {
  const at = (l: Light, x: number, y: number, z: number) => project(lightProj(l), x, y, z);

  it('puts a point on the axis in the middle of the map', () => {
    const l = spot({ d: [0.6, -0.48, -0.64] });
    const [x, y] = at(l, 2 + 0.6 * 5, 1.6 - 0.48 * 5, 3 - 0.64 * 5)!;
    expect(x).toBeCloseTo(0.5);
    expect(y).toBeCloseTo(0.5);
  });

  it('handles a light pointing straight up or down', () => {
    for (const d of [-1, 1]) {
      const [x, y] = at(spot({ d: [0, d, 0] }), 2, 1.6 + d * 4, 3)!;
      expect([x, y].map(v => Math.round(v * 1e4) / 1e4)).toEqual([0.5, 0.5]);
    }
  });

  it('puts the edge of the cone on the edge of the map', () => {
    const l = spot();
    // 0.4 rad off the axis, in the right-hand plane: x is the map's right edge.
    const [x, y] = at(l, 2 + Math.tan(0.4) * 5, 1.6, 3 - 5)!;
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0.5);
  });

  it('puts a point outside the cone outside the map', () => {
    const l = spot();
    for (const [x, y, z] of [
      [2 + 3, 1.6, 3 - 5],
      [2, 1.6 + 3, 3 - 5],
    ]) {
      const [u, v] = at(l, x, y, z)!;
      expect(u < 0 || u > 1 || v < 0 || v > 1).toBe(true);
    }
    // Behind the light there is no map position at all.
    expect(at(l, 2, 1.6, 8)).toBeUndefined();
  });

  it('clips at the range', () => {
    const m = lightProj(spot({ range: 12 }));
    const depth = (z: number) => {
      const w = m[3] * 2 + m[7] * 1.6 + m[11] * z + m[15];
      return (m[2] * 2 + m[6] * 1.6 + m[10] * z + m[14]) / w;
    };
    expect(depth(3 - 12)).toBeCloseTo(1);
    expect(depth(3 - 0.3)).toBeCloseTo(-1);
  });
});

describe('sunAt', () => {
  it('puts the middle of the shadow window SUN_AHEAD metres ahead of the eye on the ground, the way it looks', () => {
    for (const yaw of [0, 0.7, -2, Math.PI]) {
      const [x, y, z] = sunAt([10, 3, -4], yaw);
      const [fx, fz] = forward(yaw);
      expect(y).toBe(3);
      expect(x - 10).toBeCloseTo(fx * SUN_AHEAD, 9);
      expect(z + 4).toBeCloseTo(fz * SUN_AHEAD, 9);
    }
  });

  it('keeps the eye well inside the window, with four seconds of a rover at full speed ahead of it', () => {
    expect(SUN_AHEAD).toBeLessThan(SUN_AREA / 2 - 10);
    expect(SUN_AHEAD + SUN_AREA / 2).toBeGreaterThan(3.3 * ROVER.VMAX);
    // No coarser than 10 cm a texel.
    expect(SUN_AREA / SHADOW).toBeLessThan(0.1);
  });
});
