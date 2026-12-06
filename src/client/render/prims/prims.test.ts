import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../mesh';
import { boxFaces } from './box';
import { drum } from './drum';
import { quadTris } from './quad';
import { ringQuads } from './ring';

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const winding = (a: Vec3, b: Vec3, c: Vec3) => cross(sub(b, a), sub(c, a));

describe('boxFaces', () => {
  const lo: Vec3 = [-1, -2, -3];
  const hi: Vec3 = [2, 1, 4];
  const centre: Vec3 = [0.5, -0.5, 0.5];

  it('winds every face outward along its normal', () => {
    const seen: Vec3[] = [];
    boxFaces(lo, hi, 0, (q, n) => {
      seen.push(n);
      expect(q).toHaveLength(4);
      expect(dot(winding(q[0], q[1], q[2]), n)).toBeGreaterThan(0);
      expect(dot(sub(q[0], centre), n)).toBeGreaterThan(0);
    });
    expect(seen).toHaveLength(6);
  });

  it('honours each skip bit', () => {
    const bits: [number, Vec3][] = [
      [1, [0, 0, -1]],
      [2, [0, 0, 1]],
      [4, [0, -1, 0]],
      [8, [0, 1, 0]],
      [16, [-1, 0, 0]],
      [32, [1, 0, 0]],
    ];
    for (const [bit, skipped] of bits) {
      const ns: Vec3[] = [];
      boxFaces(lo, hi, bit, (_q, n) => ns.push(n));
      expect(ns).toHaveLength(5);
      expect(ns.some(n => n.every((v, k) => v === skipped[k]))).toBe(false);
    }
    let all = 0;
    boxFaces(lo, hi, 63, () => all++);
    expect(all).toBe(0);
  });
});

describe('ringQuads', () => {
  it('emits one quad per step, closing the loop', () => {
    const ring = (r: number): Vec3[] =>
      Array.from({ length: 9 }, (_, i): Vec3 => {
        const a = (2 * Math.PI * (i % 8)) / 8;
        return [r * Math.cos(a), 0, r * Math.sin(a)];
      });
    const quads: Vec3[][] = [];
    ringQuads(ring(1), ring(2), q => quads.push(q));
    expect(quads).toHaveLength(8);
    expect(quads[7][1]).toEqual(quads[0][0]);
    expect(quads[7][2]).toEqual(quads[0][3]);
  });
});

describe('quadTris', () => {
  it('emits the triangles 0-1-2 and 0-2-3', () => {
    const tris: string[][] = [];
    quadTris(['a', 'b', 'c', 'd'], (...t) => tris.push(t));
    expect(tris).toEqual([
      ['a', 'b', 'c'],
      ['a', 'c', 'd'],
    ]);
  });
});

describe('drum', () => {
  const run = (reverse: boolean) => {
    const out: { p: Vec3; n: Vec3; lid: boolean }[] = [];
    drum((p, n, _u, _v, lid) => out.push({ p, n, lid }), [0, 0], 1, 0, 2, 6, reverse);
    return out;
  };

  it('writes 9 vertices per side', () => {
    expect(run(false)).toHaveLength(6 * 9);
  });

  it('flips the winding with reverse', () => {
    const side = (reverse: boolean) => {
      const s = run(reverse).slice(0, 3);
      return dot(winding(s[0].p, s[1].p, s[2].p), s[0].n);
    };
    expect(Math.sign(side(false))).toBe(-Math.sign(side(true)));
    expect(side(true)).toBeGreaterThan(0);
  });
});
