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
import { combatHelmet, edgeAt, shellAt } from './helmet';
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
    expect(counts[0]).toBeLessThan(400);
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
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
