import { describe, expect, it } from 'vitest';
import { ZED } from '../../shared/beach';
import { BEACH } from '../../shared/beach';
import { STRIDE } from '../mesh';
import { fern, palm } from './models';
import { mound } from './mound';
import { BACK } from './constants';
import { parts } from './index';

const verts = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, (i + 1) * STRIDE));

describe('mound', () => {
  it('builds no vertex behind the runner, and fewer than all round', () => {
    const [all, side] = [[] as number[], [] as number[]];
    mound(all, 0, 0, 0, 7, [0, 0]);
    mound(side, 0, 0, 0, 7, [-1, 0]);
    expect(side.length).toBeLessThan(all.length);
    // Leaf tips and side faces sit on the facing side (x < 0); only the top and the foot's
    // corners may reach a little past the centre.
    const tops = verts(side).filter(v => v[8] < -1 && v[8] > -1.2);
    expect(tops.length).toBeGreaterThan(0);
    for (const v of verts(side)) {
      expect(v[0]).toBeLessThan(2);
    }
    const behind = verts(side).filter(v => v[0] > 1.5);
    expect(behind.length).toBe(0);
  });
});

describe('far undergrowth', () => {
  it('fills `low` with a tuft per fern', () => {
    const [o, low] = [[] as number[], [] as number[]];
    fern(o, 0, 0, 0, 3, 0, 7, 4, low);
    expect(low.length).toBeGreaterThan(0);
    expect(low.length).toBeLessThan(o.length);
  });

  it("keeps Landfall's far shapes inside the forest", () => {
    const { low } = parts(BEACH);
    expect(low.length).toBeGreaterThan(0);
    for (const v of verts(low)) {
      expect(v.every(Number.isFinite)).toBe(true);
      expect(Math.abs(v[2] - ZED / 2)).toBeLessThan(ZED / 2 + BACK + 30);
    }
  });
});

describe('palm shade', () => {
  it("paints the far palm's trunk darker at its foot and under its crown", () => {
    const o: number[] = [];
    palm(o, 0, 0, 0, 0.3, 1, 0, 0, 0);
    const trunk = verts(o).filter(v => Math.hypot(v[0], v[2]) < 0.5 && v[1] < 12);
    // The far palm's rings are at 0, 0.12, 0.7 and 1 of its height: the first and last segments
    // are the same tone, darkened at their foot and their top.
    const tone = (y: number) => {
      const s = trunk.filter(v => Math.abs(v[1] - y) < 0.05);
      expect(s.length).toBeGreaterThan(0);
      return s.reduce((m, v) => m + v[6] + v[7] + v[9], 0) / s.length;
    };
    const top = Math.max(...trunk.map(v => v[1]));
    const [foot, mid, end] = [tone(0), tone(0.7 * top), tone(top)];
    expect(foot).toBeLessThan(mid);
    expect(end).toBeLessThan(mid);
  });
});
