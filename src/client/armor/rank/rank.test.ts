import { describe, expect, it } from 'vitest';
import { armor } from '../wear';
import { COVER } from '../regions/types';
import { REGIONS } from '../regions/table';
import { STRIDE } from '../../mesh';
import { rest, solve } from '../../rig';
import { body, skin } from '../../skin/pose';
import { palette } from '../../skin/head';
import { SKULL, TOP } from '../../skin/data/head';
import { hunterWears, rankedOf } from './pieces';
import { hachigane } from './hachigane';
import { combatHelmet } from './helmet';
import { edgeAt, shellAt } from './shell';
import { brimAt } from './helmet';
import { seamAt } from './shell';
import { HELMET, HELMET_DETAIL } from './data';

/** The armour's floats cut out of the man's skin at rest with the pieces `cover` (all when absent). */
const worn = (cover?: number) => {
  const out: number[] = [];
  const s = body(2, 0);
  skin(out, s, solve(rest([0, 0, 0], 0, 0)), palette([0.9, 0.2, 0.1], undefined, undefined, true));
  const n = out.length;
  armor(out, 0, s, true, [0.9, 0.2, 0.1], false, undefined, false, undefined, false, false, cover);
  return out.slice(n);
};

describe("a ranked marine's armour", () => {
  it('is nothing at rank 1, the helmet at 2, the chest plate at 5 and everything at 9', () => {
    expect(rankedOf(undefined)).toBeUndefined();
    expect(rankedOf(1)).toEqual({ cover: 0, helmet: false });
    expect(rankedOf(2)).toEqual({ cover: COVER.HEAD, helmet: true });
    expect(rankedOf(5)).toEqual({ cover: COVER.CHEST | COVER.LEGS | COVER.HEAD, helmet: true });
    expect(rankedOf(9)).toEqual({ cover: COVER.ALL, helmet: true });
  });

  it('draws the whole suit unchanged with every piece, none with no piece, and the pieces apart', () => {
    const all = worn();
    expect(worn(COVER.ALL)).toEqual(all);
    expect(worn(0)).toHaveLength(0);
    const parts = [COVER.CHEST, COVER.ARMS, COVER.LEGS].map(c => worn(c).length);
    expect(parts.every(n => n > 0)).toBe(true);
    expect(parts.reduce((a, b) => a + b)).toBe(all.length);
    // Every plate comes with a piece, the marine's and the ninja's; the ninja's sash with none.
    expect(REGIONS.every(r => !!r.belt == (r.cover === undefined))).toBe(true);
  });

  it("holds the man's skull: 8 mm or more round it above its edge", () => {
    for (const [y, half, front, back] of SKULL) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 2 * Math.PI;
        const h = y - 1.62;
        if (h < edgeAt(a) + 0.01) {
          continue;
        }
        const s = shellAt(a, h);
        const skull = Math.hypot(
          half * Math.sin(a),
          (Math.cos(a) > 0 ? front : back) * Math.cos(a),
        );
        expect(Math.hypot(s[0], s[2])).toBeGreaterThan(skull + 0.008);
      }
    }
    expect(HELMET.c[1] + HELMET.r[1]).toBeGreaterThan(TOP - 1.62 + 0.004);
  });

  it('is a few hundred vertices far, more close', () => {
    const counts = HELMET_DETAIL.map((_, l) => combatHelmet([1, 0, 0], l).length / STRIDE);
    console.log('helmet vertices by level', counts);
    expect(counts[0]).toBeLessThan(800);
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
    expect(counts[2]).toBeLessThan(6000);
  });

  // The user's redesign, 2026-12-19: a wide band over the brow with a brim, a cheek frame down to
  // the chin, the face open.
  it('wears a band 4 to 5 cm tall over the brow, its brim 1 to 1.5 cm out', () => {
    expect(seamAt(0) - edgeAt(0)).toBeGreaterThanOrEqual(0.04);
    expect(seamAt(0) - edgeAt(0)).toBeLessThanOrEqual(0.05);
    expect(brimAt(0)).toBeGreaterThanOrEqual(0.01);
    expect(brimAt(0)).toBeLessThanOrEqual(0.015);
    expect(brimAt(Math.PI / 2)).toBe(0);
  });

  it('runs its cheek frame down to the chin and leaves the face open', () => {
    for (let l = 0; l < 3; l++) {
      const v = combatHelmet([1, 0, 0], l);
      const at = (i: number) => [v[i * STRIDE], v[i * STRIDE + 1], v[i * STRIDE + 2]];
      const n = v.length / STRIDE;
      const ys = Array.from({ length: n }, (_, i) => at(i)[1]);
      // The chin's foot is 3.5 cm under the head joint (1.585 m on the man): the cup reaches under it.
      expect(Math.min(...ys)).toBeLessThan(-0.035);
      // Nothing in front of the eyes, nor of the nose and the mouth: corners and middles of every triangle.
      const face = ([x, y, z]: number[]) =>
        z < -0.05 &&
        ((Math.abs(x) < 0.05 && y > 0.03 && y < 0.075) ||
          (Math.abs(x) < 0.035 && y > -0.02 && y <= 0.03));
      for (let i = 0; i < n; i += 3) {
        const tri = [at(i), at(i + 1), at(i + 2)];
        const mid = [0, 1, 2].map(k => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
        expect([...tri, mid].filter(face)).toEqual([]);
      }
    }
  });

  it('leaves the Hunter his half mask, bracers and boots, and splits his plates by piece', () => {
    for (const part of ['Mandible shell', 'Visor grille', 'Mask lining', 'Belt', 'Boot lames L']) {
      expect(hunterWears(part, 0)).toBe(true);
    }
    expect(hunterWears('Cranial shell', 0)).toBe(false);
    expect(hunterWears('Cranial shell', COVER.HEAD)).toBe(true);
    expect(hunterWears('Shoulder plates', COVER.CHEST | COVER.HEAD)).toBe(false);
    expect(hunterWears('Rib guard', COVER.CHEST)).toBe(true);
  });

  it("puts the ninja's brow plate over his eyes' line, a few hundred vertices far", () => {
    const v = hachigane(0);
    const ys = Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 1]);
    expect(Math.min(...ys)).toBeGreaterThan(0.085);
    expect(v.length / STRIDE).toBeLessThan(400);
  });
});
