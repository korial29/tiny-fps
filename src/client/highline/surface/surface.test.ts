import { describe, expect, it } from 'vitest';
import { TEX } from '../../../shared/types';
import { STRIDE } from '../../mesh';
import { CITY_HEAD } from './glsl';
import { ARCH, HS, INDEX, SURFACES } from './ids';
import { surface, surfaces } from './index';

/** One vertex in the format of mesh.ts: at the origin, normal n, layer l. */
const vertex = (n: [number, number, number], l: number) => [0, 0, 0, ...n, 0, 0, l, 1];

describe('surfaces', () => {
  it('names each by a layer that rounds to the shared one it stands in for', () => {
    const base = [
      TEX.CONCRETE,
      TEX.CONCRETE,
      TEX.CONCRETE,
      TEX.GLASS,
      TEX.STEEL,
      TEX.GRATE,
      TEX.PAINT,
      TEX.PAINT,
      TEX.PAINT,
      TEX.PAINT,
    ];
    SURFACES.forEach((s, i) => {
      expect(Math.round(s.layer)).toBe(base[i]);
      expect(Math.abs(s.layer - base[i])).toBeGreaterThan(0.05);
    });
    expect(new Set(SURFACES.map(s => s.layer)).size).toBe(SURFACES.length);
    expect(INDEX.CURTAIN).toBe(SURFACES.findIndex(s => s.layer === ARCH.CURTAIN));
  });

  it('makes one HS x HS layer each, a height in alpha that varies on every one', () => {
    const px = surfaces();
    expect(px).toHaveLength(SURFACES.length * HS * HS * 4);
    for (let l = 0; l < SURFACES.length; l++) {
      const a = new Set<number>();
      for (let i = 3; i < HS * HS * 4; i += 4 * 97) {
        a.add(px[l * HS * HS * 4 + i]);
      }
      expect(a.size).toBeGreaterThan(3);
    }
  });

  it('frames the curtain wall: a mullion each metre, pale against the dark glass', () => {
    const px = surfaces();
    const green = (x: number, y: number) =>
      px[
        (INDEX.CURTAIN * HS * HS + Math.floor((y / 4) * HS) * HS + Math.floor((x / 4) * HS)) * 4 + 1
      ];
    for (const x of [1, 2, 3]) {
      expect(green(x, 1.5)).toBeGreaterThan(green(x + 0.5, 1.5) + 80);
    }
  });

  it('moves the city onto its surfaces: floors and walls apart, tread only on what is stood on', () => {
    const up: [number, number, number] = [0, 1, 0];
    const side: [number, number, number] = [1, 0, 0];
    const v = [
      ...vertex(up, TEX.CONCRETE),
      ...vertex(side, TEX.CONCRETE),
      ...vertex(side, TEX.GLASS),
      ...vertex(up, TEX.STEEL),
      ...vertex(side, TEX.STEEL),
      ...vertex(up, TEX.PAINT),
      ...vertex(side, TEX.PAINT),
      ...vertex(side, TEX.GRATE),
      ...vertex(side, ARCH.PODIUM),
    ];
    const layers = (w: number[]) => w.filter((_, i) => i % STRIDE === 8);
    expect(layers(surface([...v], true))).toEqual([
      ARCH.ROOF,
      ARCH.WALL,
      ARCH.CURTAIN,
      ARCH.TREAD,
      ARCH.STEEL,
      ARCH.DECK,
      ARCH.PAINT,
      TEX.GRATE,
      ARCH.PODIUM,
    ]);
    expect(layers(surface([...v], false))[3]).toBe(ARCH.STEEL);
  });

  it('tells the shader every surface, each layer within its own test', () => {
    for (const s of SURFACES) {
      expect(CITY_HEAD).toContain(`abs(L-${s.layer.toFixed(2)})<.02`);
    }
    const gaps = SURFACES.flatMap(a =>
      SURFACES.filter(b => b !== a).map(b => Math.abs(a.layer - b.layer)),
    );
    expect(Math.min(...gaps)).toBeGreaterThan(0.04);
  });
});

describe('drawn strokes in the surfaces (2026-12-19)', () => {
  it('inks the walls’ form joints brown, and paints a band under a cream stripe at the storey’s foot', () => {
    const px = surfaces();
    const at = (x: number, y: number) => {
      const k =
        (INDEX.WALL * HS * HS + Math.floor((y / 4) * HS) * HS + Math.floor((x / 4) * HS)) * 4;
      return [px[k], px[k + 1], px[k + 2]];
    };
    // Along the joint 2 m across: darker than the panel beside it, and warmer (red over blue).
    let dark = 0;
    for (let y = 1.5; y < 3.9; y += 0.1) {
      const [r, , b] = at(2 + 0.5 / 128, y);
      dark += r < at(2.3, y)[0] - 40 && r > b ? 1 : 0;
    }
    expect(dark).toBeGreaterThan(15);
    // The band under BAND_TOP is darker than the bare concrete over its stripe, the stripe paler.
    expect(at(0.6, 0.6)[1]).toBeLessThan(at(0.6, 1.7)[1] - 20);
    expect(at(0.6, 1.28)[1]).toBeGreaterThan(at(0.6, 1.7)[1]);
  });
});
