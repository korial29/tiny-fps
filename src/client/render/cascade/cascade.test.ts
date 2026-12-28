// The sun's near shadow window (render/cascade/, 2026-12-28).
import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { LEAVES } from '../../palms/leaves';
import { SHADOW } from '../constants';
import { MAX_SHADOWS } from '../lights';
import { flatFrag } from '../detail/flat';
import { FLAT_PIECES } from '../shader/flat';
import highline from '../../highline/highline';
import { frag } from '../shader/frag';
import { SHADE } from '../shader/pieces';
import { sunAt, sunProj } from '../camera';
import type { Pieces } from '../store';
import { nearPieces } from './cull';
import { NEAR_AREA, NEAR_LAYER } from './data';
import { sharpened } from './glsl';
import { nearSun } from './sun';

const SUN: Vec3 = [0.4, 0.8, 0.45];
const clip = (m: Float32Array, p: Vec3) =>
  [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);

describe('the near window', () => {
  const eye: Vec3 = [12.3, 4.5, -31.7];
  const wide = sunProj(SUN, sunAt(eye, 0.7));
  const { m, wn } = nearSun(SUN, eye, 0.7, wide);

  it('is reached from the wide one by the move and the scale the shader has', () => {
    for (const p of [eye, [10, 0, -36], [15, 7, -40]] as Vec3[]) {
      const [far, near] = [clip(wide, p), clip(m, p)];
      expect(far[0] * wn[3] + wn[0]).toBeCloseTo(near[0], 4);
      expect(far[1] * wn[3] + wn[1]).toBeCloseTo(near[1], 4);
      expect(far[2] + wn[2]).toBeCloseTo(near[2], 4);
    }
  });

  it('moves by whole texels, so that no edge crawls as the player walks', () => {
    const p: Vec3 = [10, 0, -36];
    for (let i = 1; i < 40; i++) {
      const e: Vec3 = [eye[0] + i * 0.013, eye[1], eye[2] - i * 0.017];
      const yaw = 0.7 + i * 0.01;
      const moved = clip(nearSun(SUN, e, yaw, sunProj(SUN, sunAt(e, yaw))).m, p);
      for (const k of [0, 1]) {
        const texels = ((moved[k] - clip(m, p)[k]) * SHADOW) / 2;
        expect(Math.abs(texels - Math.round(texels))).toBeLessThan(0.02);
      }
    }
  });

  it('has a layer of its own after the lights', () => {
    expect(NEAR_LAYER).toBe(MAX_SHADOWS + 1);
  });

  it('draws the runners in it, and leaves the far ones out', () => {
    const man = (x: number) => ({ x, y: 0, z: eye[2] }) as PlayerState;
    const piece = (x: number) => ({ t: [x, 1, eye[2]] }) as unknown as Pieces[number];
    const far = eye[0] + NEAR_AREA * 3;
    const crowd = [man(eye[0]), man(far), man(eye[0] + 1)];
    const pieces = [0, eye[0], far, far, eye[0] + 1, 0].map(piece);
    const spans = [1, 0, 0, 1, 2, 2, 0, 0, 2, 4, 3, 0, 0, 4, 5];
    const runs: number[][] = [];
    nearPieces(m, crowd, spans, pieces, (...r) => runs.push(r));
    expect(runs).toEqual([
      [0, 2],
      [4, 6],
    ]);
  });
});

describe('the SHARP twins', () => {
  it.each([
    ['scene', frag(highline())],
    ['leaves', LEAVES],
    ['flat', flatFrag(FLAT_PIECES)],
  ])('put the near window in the %s program, once', (_, src) => {
    expect(src).not.toContain('Wn');
    const out = sharpened(src);
    expect(out.split('uniform vec4 Wn;').length).toBe(2);
    expect(out.split(SHADE).length).toBe(2);
    expect(out).toContain('if(nk<1.){');
  });
});
