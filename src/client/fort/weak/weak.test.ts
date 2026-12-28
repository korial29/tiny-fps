import { describe, expect, it } from 'vitest';
import { FORT } from '../../../shared/fort/level';
import { PLACES } from '../../../shared/fort/places';
import type { WeakState } from '../../../shared/weak/state';
import { build } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { STRIDE } from '../../mesh';
import { palette } from '../../render/level';
import type { WeakScene } from '../../render/scene';
import type { Pieces } from '../../render/store';
import { Verts } from '../../verts';
import { BLINK, BURST } from './data';
import { createWeak, pulse, reach } from './index';

const SPOTS = PLACES.weak!;
const pal = palette(build(FORT));
const scene = (blows = 0, open = false): WeakScene => ({
  spots: SPOTS.map((weak): WeakState => ({ weak, blows, open })),
  told: [],
});
/** The pulse's top. */
const TOP = BLINK.period / 2;
const middle = (k: number) => [0, 1, 2].map(i => (SPOTS[k].min[i] + SPOTS[k].max[i]) / 2) as Vec3;
/** `d` metres before the spot `k`, on the player's side or, under 0, behind it. */
const before = (k: number, d: number): Vec3 => {
  const [x, y, z] = middle(k);
  return [x + Math.sign(x) * d, y, z];
};

describe('the weak spots drawn', () => {
  /** One frame of a match just joined. */
  const frame = (s: WeakScene | undefined, eye: Vec3, now: number) => {
    const weak = createWeak(pal);
    const pieces: Pieces = [];
    const v = new Verts();
    weak.pieces(pieces, s, eye, now);
    weak.glow(v, now);
    return { pieces, drawn: v.length / STRIDE, lights: weak.lit(() => [])(eye).length };
  };

  it('gives each its own piece by the blows it took, and another once broken', () => {
    const at = (s: WeakScene) => frame(s, [0, 60, 0], 0).pieces.map(p => p.m.first);
    const [whole, struck, open] = [at(scene()), at(scene(1)), at(scene(0, true))];
    SPOTS.forEach((w, k) => {
      expect(struck[k] === whole[k], w.kind).toBe(w.kind === 'window');
      expect(open[k], w.kind).not.toBe(whole[k]);
    });
    expect(frame(undefined, [0, 60, 0], 0).pieces.map(p => p.m.first)).toEqual(whole);
  });

  it('blinks a closed one alone, near, on the side one comes from', () => {
    SPOTS.forEach((w, k) => {
      const near = before(k, 4);
      expect(frame(scene(), near, TOP).drawn, w.kind).toBeGreaterThan(0);
      expect(frame(scene(), near, TOP).lights, w.kind).toBe(1);
      for (const [s, eye, now] of [
        [scene(), near, 0],
        [scene(), before(k, BLINK.far + 0.1), TOP],
        [scene(), before(k, -4), TOP],
      ] as const) {
        expect(frame(s, eye, now), w.kind).toMatchObject({ drawn: 0, lights: 0 });
      }
    });
    expect(pulse(0)).toBe(0);
    expect(pulse(TOP)).toBeCloseTo(1);
    expect(reach(BLINK.far)).toBe(0);
  });

  it('puts few vertices in the store', () => {
    const most = (s: WeakScene) => Math.max(...frame(s, [0, 60, 0], 0).pieces.map(p => p.m.count));
    expect(
      Math.max(most(scene()), most(scene(1)), most(scene(2)), most(scene(0, true))),
    ).toBeLessThan(16_000);
  });

  it('throws debris at the break and at a blow, for a moment', () => {
    const w = createWeak(pal);
    const v = new Verts();
    const drawn = (s: WeakScene, now: number) => {
      v.length = 0;
      w.pieces([], s, [0, 60, 0], now);
      w.glow(v, now);
      return v.length / STRIDE;
    };
    expect(drawn(scene(), 10)).toBe(0);
    const struck = scene(1);
    struck.told.push({ t: 'weak', k: 0, kind: 'wall', at: middle(0) });
    expect(drawn(struck, 11)).toBe(BURST.blow * 12);
    expect(struck.told).toHaveLength(0);
    expect(drawn(scene(1), 11.1 + BURST.life)).toBe(0);
    // One joining a match already broken into sees none fly.
    expect(drawn(scene(0, true), 14)).toBeGreaterThan(0);
    expect(drawn(scene(0, true), 14.1 + BURST.life)).toBe(0);
    const late = createWeak(pal);
    late.pieces([], scene(0, true), [0, 60, 0], 20);
    v.length = 0;
    late.glow(v, 20);
    expect(v.length).toBe(0);
  });
});
