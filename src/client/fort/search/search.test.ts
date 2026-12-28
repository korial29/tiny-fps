import { describe, expect, it } from 'vitest';
import { fragAs } from '../../../../test/shaders';
import { FORT } from '../../../shared/fort/level';
import { PLACES } from '../../../shared/fort/places';
import { LAMP_R } from '../../../shared/infiltration/data';
import { inBeam } from '../../../shared/infiltration/pools';
import type { Pool } from '../../../shared/infiltration/pools';
import { MAPS } from '../../../shared/maps';
import { build } from '../../../shared/world';
import { viewProj } from '../../render/camera';
import { MAX_SHADOWS } from '../../render/lights';
import { palette } from '../../render/level';
import type { Pieces } from '../../render/store';
import { turn } from '../../rig';
import type { Vec3 } from '../../mesh';
import { aimed } from '../towers';
import { BEAMS } from './data';
import { CONE, FORT_SHADER } from './glsl';
import { createSearch, turned } from './index';

const LAMPS = PLACES.searchlights!;
const search = createSearch(palette(build(FORT)));

/** Every lamp's pool at `n` places of each leg of its way. */
const pools = (n = 5): Pool[][] =>
  Array.from({ length: n }, (_, i) =>
    LAMPS.map(({ at, sweep, r }): Pool => {
      const s = (i / (n - 1)) * (sweep.length - 1);
      const k = Math.min(Math.floor(s), sweep.length - 2);
      const middle = sweep[k].map((c, j) => c + (sweep[k + 1][j] - c) * (s - k)) as Vec3;
      return { head: at, middle, r, lit: true };
    }),
  );

/** The shader's own text (CONE) run here: scalars alone, so GLSL and JavaScript read it the same. */
const drawn = (() => {
  type P = { x: number; y: number; z: number };
  const run = new Function(
    'a',
    'm',
    'p',
    `const sqrt=Math.sqrt;${CONE.replaceAll('float ', 'const ')}`,
  ) as (a: P, m: P, p: P) => number;
  const at = ([x, y, z]: Vec3): P => ({ x, y, z });
  return (a: Vec3, m: Vec3, p: Vec3) => run(at(a), at(m), at(p));
})();

const above = (eye: Vec3 = [0, 60, 8]) => viewProj(eye, 0, -Math.PI / 2 + 0.01, 1.6);

describe('the searchlights drawn', () => {
  it('lights the cone the rule judges, on the floor and over it', () => {
    let [on, off] = [0, 0];
    for (const { head, middle, r } of pools().flat()) {
      for (let a = 0; a < 6.28; a += 0.31) {
        for (const y of [-1, 0, 0.9, 1.7, 3.6]) {
          for (const d of [0.2, r - 0.4, r - 0.02, r + 0.02, r + 0.6]) {
            // Down the light through the pool's own point.
            const k = 1 - y / head[1];
            const p = [middle[0] + d * Math.cos(a), 0, middle[2] + d * Math.sin(a)].map(
              (c, i) => head[i] + (c - head[i]) * k,
            ) as Vec3;
            const lit = drawn(head, middle, p) <= r;
            expect(lit).toBe(inBeam(head, middle, r, p));
            on += +lit;
            off += +!lit;
          }
        }
      }
      // Nothing at the lamp's height nor over it.
      expect(drawn(head, middle, [head[0], head[1] + 1, head[2]])).toBeGreaterThan(r);
    }
    expect(Math.min(on, off)).toBeGreaterThan(1000);
  });

  it('puts the whole pool in its shadow map, from the lamp’s rim on', () => {
    const m = new Float32Array(16 * MAX_SHADOWS);
    for (const at of pools()) {
      expect(search.aim(above(), at, m, 0, MAX_SHADOWS)).toBe(BEAMS);
      at.forEach(({ head, middle, r }, k) => {
        const o = k * 16;
        const clip = ([x, y, z]: Vec3) =>
          [0, 1, 2, 3].map(i => m[o + i] * x + m[o + 4 + i] * y + m[o + 8 + i] * z + m[o + 12 + i]);
        for (let a = 0; a < 6.28; a += 0.2) {
          const [x, y, z, w] = clip([
            middle[0] + r * Math.cos(a),
            middle[1],
            middle[2] + r * Math.sin(a),
          ]);
          expect(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) / w).toBeLessThan(1);
        }
        const l = Math.hypot(...head.map((c, i) => middle[i] - c));
        const rim = clip(head.map((c, i) => c + ((middle[i] - c) / l) * LAMP_R) as Vec3);
        expect(rim[2] / rim[3]).toBeCloseTo(-1, 3);
        expect(rim[3]).toBeCloseTo(LAMP_R, 3);
        expect(rim[0]).toBeCloseTo(0, 3);
        expect(rim[1]).toBeCloseTo(0, 3);
        // A right-handed map: up is up.
        expect(m[o + 5]).toBeGreaterThan(0);
      });
    }
  });

  it('turns the heads to their pools, and puts a lamp out at once', () => {
    const [at] = pools();
    const pieces: Pieces = [];
    search.pieces(pieces, at);
    expect(pieces).toHaveLength(2 * BEAMS);
    at.forEach(({ head, middle }, k) => {
      const [yoke, lamp] = [pieces[2 * k], pieces[2 * k + 1]];
      const l = Math.hypot(...head.map((c, i) => middle[i] - c));
      turn(lamp.q, [0, 0, -1]).forEach((c, i) =>
        expect(c).toBeCloseTo((middle[i] - head[i]) / l, 5),
      );
      expect(turn(yoke.q, [0, 0, -1])[1]).toBeCloseTo(0, 5);
      expect(lamp.t).toEqual(LAMPS[k].at);
    });
    const glowing = pieces[1].m;
    const out = at.map((p, k) => ({ ...p, lit: k !== 0 }));
    pieces.length = 0;
    search.pieces(pieces, out);
    expect(pieces[1].m).not.toBe(glowing);
    expect(pieces[3].m).toBe(glowing);
    const m = new Float32Array(16 * MAX_SHADOWS);
    expect(search.aim(above(), out, m, 0, MAX_SHADOWS)).toBe(BEAMS - 1);
    expect(search.sl[3]).toBe(-1);
    expect([search.sl[7], search.sl[11]]).toEqual([0, 1]);
    // No pool known (a portrait, before the first snapshot): all out.
    expect(search.aim(above(), undefined, m, 0, MAX_SHADOWS)).toBe(0);
    expect([3, 7, 11].map(i => search.sl[i])).toEqual([-1, -1, -1]);
  });

  it('turns a piece as the towers’ own frame', () => {
    const q: [number, number, number, number] = [0, 0, 0, 1];
    for (const [yaw, pitch] of [
      [0.7, 0.4],
      [-2.6, 1.1],
    ]) {
      turned(q, yaw, pitch);
      const want = aimed([0, 0, 0], yaw, pitch)([0.3, -0.5, 0.8]);
      turn(q, [0.3, -0.5, 0.8]).forEach((c, i) => expect(c).toBeCloseTo(want[i], 6));
    }
  });

  it('makes no shadow map for a beam out of view', () => {
    const [at] = pools();
    const m = new Float32Array(16 * MAX_SHADOWS);
    // From the fort's south-west corner, away from it.
    expect(search.aim(viewProj([-60, 2, 60], Math.PI * 0.75, 0, 1.6), at, m, 0, MAX_SHADOWS)).toBe(
      0,
    );
  });

  it('is compiled on the fort alone', () => {
    expect(fragAs(FORT)).toContain('uniform vec4 Sl[');
    for (const def of Object.values(MAPS)) {
      expect(fragAs(def)).not.toContain('Sl[');
    }
    expect(FORT_SHADER.uniforms).toEqual(['Sl']);
  });
});
