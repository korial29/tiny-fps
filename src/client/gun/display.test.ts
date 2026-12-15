import { describe, expect, it } from 'vitest';
import { CHARGE_MAX } from '../../shared/constants/guns';
import { held } from './held';
import { readout } from './display';
import { SCREEN } from './plasma/body';
import { dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { IDENT, verts } from './testing';

describe('the readout on the plasma pistol’s screen', () => {
  const v = (n: number, spare?: number) => verts(readout(n, 0, true, false, spare));
  /** Across, up and out of the screen (plasma/body.ts SCREEN), from its middle. */
  const on = (p: Vec3) => {
    const d = sub(p, SCREEN.at);
    return [d[0], dot(d, SCREEN.up), dot(d, unit(SCREEN.n))];
  };
  // Its pieces in order: the big digits, the small ones, the header bar (3 quads), the frame (8).
  const SEGS = [6, 2, 5, 5, 4, 5, 6, 3, 7, 6];
  /** The segments of a number: four triangles each. */
  const segs = (n: number) => [...`${n}`].reduce((s, c) => s + SEGS[+c], 0) * 12;
  const big = (n: number, spare?: number) => v(n, spare).slice(0, segs(n));
  const small = (n: number, spare: number) => v(n, spare).slice(segs(n), segs(n) + segs(spare));
  const frame = (n: number) => v(n).slice(-48);

  it('is the shots in the battery in big digits, the spare ones small under them, unpadded', () => {
    expect(v(7)).toHaveLength(segs(7) + 18 + 48);
    expect(v(12, 30)).toHaveLength(segs(12) + segs(30) + 18 + 48);
    // Every piece glows, on the screen a hair out of it.
    for (const x of v(88, 445)) {
      expect(x.layer).toBe(-2);
      const [a, b, d] = on(x.p);
      expect(Math.abs(a)).toBeLessThan(SCREEN.half[0]);
      expect(Math.abs(b)).toBeLessThan(SCREEN.half[1]);
      expect(d).toBeGreaterThan(0.0004);
      expect(d).toBeLessThan(0.0012);
    }
  });

  it('puts the big digits above the small ones, the small ones right-aligned, larger the big', () => {
    const [B, S] = [big(9, 445), small(9, 445)].map(q => q.map(x => on(x.p)));
    const h = (q: number[][]) => Math.max(...q.map(p => p[1])) - Math.min(...q.map(p => p[1]));
    expect(h(B)).toBeGreaterThan(h(S) * 1.4);
    expect(Math.min(...B.map(p => p[1]))).toBeGreaterThan(Math.max(...S.map(p => p[1])));
    // The spare's right edge is further right than the big digit's, near the screen's edge.
    expect(Math.max(...S.map(p => p[0]))).toBeGreaterThan(Math.max(...B.map(p => p[0])) + 0.01);
    // Right-aligned: 4 and 445 end at the same place.
    const right = (q: number[][]) => Math.max(...q.map(p => p[0]));
    expect(right(small(9, 4).map(x => on(x.p)))).toBeCloseTo(right(S), 3);
  });

  it('reads left to right as the player sees it from behind: the tens on the left', () => {
    // 1 is two bars, drawn first; all of the 0 is right of them.
    const x = big(10).map(q => on(q.p)[0]);
    expect(Math.max(...x.slice(0, 24))).toBeLessThan(Math.min(...x.slice(24)));
  });

  it('runs a header bar along the top and a thin frame round the screen, dimmer, of the digits’ colour', () => {
    const [d] = big(40);
    const header = v(40)
      .slice(-66, -48)
      .map(x => on(x.p));
    expect(Math.min(...header.map(p => p[1]))).toBeGreaterThan(
      Math.max(...big(40).map(x => on(x.p)[1])),
    );
    for (const x of frame(40)) {
      expect(Math.max(...x.c)).toBeLessThan(Math.max(...d.c) * 0.6);
      expect(x.c[0] / x.c[2]).toBeCloseTo(d.c[0] / d.c[2], 5);
    }
    const f = frame(40).map(x => on(x.p));
    expect(Math.max(...f.map(p => p[0]))).toBeGreaterThan(SCREEN.half[0] - 0.002);
    expect(Math.max(...f.map(p => p[1]))).toBeGreaterThan(SCREEN.half[1] - 0.002);
  });

  it('is cyan above four and red at four and under, its frame with it', () => {
    for (const x of big(40)) {
      expect(x.c[2]).toBeGreaterThan(x.c[0] * 2);
    }
    for (const n of [4, 0]) {
      for (const x of [...big(n), ...frame(n)]) {
        expect(x.c[0]).toBeGreaterThan(x.c[1] * 3);
      }
    }
  });

  it('shows no gauge unless the gun charges, and then CHARGE_MAX cells under the big digits, `level` of them lit', () => {
    expect(readout(40, 0)).toBe(readout(40));
    const glowing = (level: number) => verts(readout(40, level)).filter(x => x.layer == -2);
    const extra = (level: number) => glowing(level).length - glowing(0).length;
    expect(extra(3)).toBe(3 * 6);
    expect(extra(CHARGE_MAX)).toBe(CHARGE_MAX * 6);
    // Drawn last, over the frame.
    const cells = glowing(3)
      .slice(-18)
      .map(x => on(x.p));
    const low = Math.min(...big(40).map(x => on(x.p)[1]));
    for (const p of cells) {
      expect(p[1]).toBeLessThan(low);
    }
    expect(readout(40, 2)).toBe(readout(40, 2));
    expect(readout(40, 2)).not.toBe(readout(40, 3));
  });

  it('shows a different number differently, and the same the same, clamped to 99 and 999', () => {
    expect(readout(12, 0, true, false, 5)).toBe(readout(12, 0, true, false, 5));
    expect(readout(12)).not.toEqual(readout(21));
    expect(readout(12, 0, true, false, 5)).not.toEqual(readout(12, 0, true, false, 6));
    expect(readout(250)).toBe(readout(99));
    expect(readout(-3)).toBe(readout(0));
    expect(readout(9, 0, true, false, 5000)).toBe(readout(9, 0, true, false, 999));
  });

  it('is drawn with the gun when given the ammo, and not without', () => {
    const [a, b, c] = [0, 1, 2].map(() => [] as number[]);
    held(a, [0, 0, 0], IDENT, 1);
    held(b, [0, 0, 0], IDENT, 1, 1, 30);
    held(c, [0, 0, 0], IDENT, 0, 1, 30);
    expect(b.length).toBe(a.length + readout(30).length);
    expect(c.length).toBeGreaterThan(readout(30).length);
  });
});
