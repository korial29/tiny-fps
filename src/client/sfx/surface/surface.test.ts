import { describe, expect, it } from 'vitest';
import { BEACH } from '../../../shared/beach/level';
import { GRAVITY } from '../../../shared/constants/core';
import { ROOFTOPS } from '../../../shared/map';
import { MOON } from '../../../shared/moon';
import { ground } from '../../../shared/relief';
import { STILL } from '../../../shared/physics';
import { EV, TEX } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { atPoint, build } from '../../../shared/world';
import type { Brush, World, WorldDef } from '../../../shared/world';
import type { Audio } from '../audio';
import { createFoley } from '../foley';
import { SOUND } from '../sounds';
import { LANDING, STEP_OF, SURFACE } from './data';
import { surfaceAt } from './index';
import { dropOf, landing, loudness } from './land';

const box = (top: number, y = 1, x = 0): Brush => ({
  min: [x - 2, y - 1, -2],
  max: [x + 2, y, 2],
  top,
  side: TEX.BRICK,
});
const world = (brushes: Brush[], over: Partial<WorldDef> = {}): World =>
  build({ ...ROOFTOPS, brushes, relief: undefined, ...over });

interface Played {
  id: number;
  gain?: number;
  rate?: number;
}
const fake = () => {
  const played: Played[] = [];
  const audio = {
    play: (id: number, _at?: unknown, gain?: number, rate?: number) =>
      void played.push({ id, gain, rate }),
    loop: () => ({ set: () => {} }),
    muted: false,
  } as unknown as Audio;
  return { audio, played };
};
const player = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 1,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});

describe('the surface under the feet', () => {
  it.each([
    [TEX.CONCRETE, SURFACE.STONE],
    [TEX.BRICK, SURFACE.STONE],
    [TEX.TILE, SURFACE.STONE],
    [TEX.MOSS, SURFACE.STONE],
    [TEX.ROCK, SURFACE.STONE],
    [TEX.PAINT, SURFACE.STONE],
    [TEX.WALL, SURFACE.STONE],
    [TEX.METAL, SURFACE.METAL],
    [TEX.STEEL, SURFACE.METAL],
    [TEX.GRATE, SURFACE.METAL],
    [TEX.HULL, SURFACE.METAL],
    [TEX.WOOD, SURFACE.WOOD],
    [TEX.GLASS, SURFACE.GLASS],
    [TEX.FABRIC, SURFACE.SOFT],
    [TEX.HIDE, SURFACE.SOFT],
  ])('is the brush top’s: TEX %i sounds as surface %i', (tex, surface) => {
    const w = world([box(tex)]);
    expect(surfaceAt(w, 0, 1, 0)).toBe(surface);
    // On its edge, the centre just off it: still on it.
    expect(surfaceAt(w, 2.3, 1, 0)).toBe(surface);
  });

  it('takes the highest top under the feet, never one over them nor a bound', () => {
    const w = world([box(TEX.METAL, 1), box(TEX.WOOD, 3), box(TEX.GLASS, 0.5)]);
    expect(surfaceAt(w, 0, 1, 0)).toBe(SURFACE.METAL);
    expect(surfaceAt(w, 0, 3, 0)).toBe(SURFACE.WOOD);
    expect(surfaceAt(w, 0, 0.98, 0)).toBe(SURFACE.METAL);
    expect(surfaceAt(w, 0, 0.6, 0)).toBe(SURFACE.GLASS);
    expect(surfaceAt(world([{ ...box(TEX.METAL), sheer: true }]), 0, 1, 0)).toBe(SURFACE.STONE);
  });

  it.each([
    ['moon', SURFACE.DUST],
    ['beach', SURFACE.SAND],
    ['seraph', SURFACE.STONE],
    ['city', SURFACE.STONE],
  ] as const)('off the brushes is the ground of the scenery: %s', (scenery, surface) => {
    expect(surfaceAt(world([box(TEX.METAL, 1, 50)], { scenery }), 0, 0, 0)).toBe(surface);
  });

  it.each([
    ['Tranquility', MOON, SURFACE.DUST],
    ['Landfall', BEACH, SURFACE.SAND],
  ] as const)('is the relief’s on %s, away from the brushes', (_, def, surface) => {
    const w = build(def);
    let found = 0;
    for (let x = -60; x <= 60 && found < 5; x += 7) {
      for (let z = -60; z <= 60 && found < 5; z += 7) {
        const y = ground(w, x, z);
        if (y > -Infinity && atPoint(w, x, z).every(i => w.def.brushes[i].max[1] > y + 1)) {
          expect(surfaceAt(w, x, y, z)).toBe(surface);
          found++;
        }
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});

describe('a landing', () => {
  const mix = (h: number, step: number = SOUND.STEP) => {
    const { audio, played } = fake();
    landing(audio, step, h);
    return played;
  };
  const of = (ps: Played[], id: number) => ps.find(p => p.id === id);

  it('is a firm footstep from a hop, LAND from a ledge, and adds LAND_HEAVY only over its height', () => {
    expect(mix(0.4).map(p => p.id)).toEqual([SOUND.STEP]);
    expect(mix(1.5).map(p => p.id)).toEqual([SOUND.STEP, SOUND.LAND]);
    expect(of(mix(LANDING.HEAVY[0]), SOUND.LAND_HEAVY)).toBeUndefined();
    expect(of(mix(LANDING.HEAVY[0] + 0.1), SOUND.LAND_HEAVY)).toBeDefined();
    expect(mix(10).map(p => p.id)).toEqual([SOUND.STEP, SOUND.LAND, SOUND.LAND_HEAVY]);
  });

  it('grows louder and lower with the height, to its full at FULL', () => {
    const hs = [0.3, 0.5, 1, 1.5, 2, 3, 4, 6];
    for (let i = 1; i < hs.length; i++) {
      expect(loudness(hs[i])).toBeGreaterThan(loudness(hs[i - 1]));
      const [a, b] = [mix(hs[i - 1]), mix(hs[i])];
      expect(b[0].gain!).toBeGreaterThan(a[0].gain!);
      expect(b[0].rate!).toBeLessThan(a[0].rate!);
      if (of(a, SOUND.LAND)) {
        expect(of(b, SOUND.LAND)!.gain!).toBeGreaterThan(of(a, SOUND.LAND)!.gain!);
      }
    }
    expect(loudness(LANDING.FULL)).toBe(1);
    expect(loudness(30)).toBe(1);
    expect(of(mix(6), SOUND.LAND_HEAVY)!.gain).toBeCloseTo(0, 6);
  });

  it('plays the surface’s footstep under it, lower', () => {
    const ps = mix(2, SOUND.STEP_METAL);
    expect(ps[0].id).toBe(SOUND.STEP_METAL);
    expect(ps[0].rate!).toBeLessThan(of(ps, SOUND.LAND)!.rate!);
  });

  it('turns a speed into the height it was fallen from', () => {
    expect(dropOf(Math.sqrt(2 * GRAVITY * 3), GRAVITY)).toBeCloseTo(3, 9);
  });
});

describe('the foley on a map', () => {
  const land = (w: World, fall: number) => {
    const { audio, played } = fake();
    createFoley(audio, undefined, undefined, w).me(player(), { ev: EV.LAND, fall }, 0);
    return played;
  };

  it('sounds each footstep on the surface under it, the wall run on the wall', () => {
    const { audio, played } = fake();
    const f = createFoley(
      audio,
      undefined,
      undefined,
      world([box(TEX.GRATE), box(TEX.WOOD, 1, 10)]),
    );
    f.me(player(), { ev: 0, fall: 0 }, 0);
    f.me(player(), { ev: 0, fall: 0 }, 1);
    f.me(player({ x: 10 }), { ev: 0, fall: 0 }, 2);
    f.me(player({ x: 30 }), { ev: 0, fall: 0 }, 3);
    expect(played.map(p => p.id)).toEqual([SOUND.STEP_METAL, SOUND.STEP_WOOD, SOUND.STEP]);
    expect(STEP_OF).toHaveLength(Object.keys(SURFACE).length);
  });

  it('lands on the surface under it: a clank on metal, a crunch in the sand', () => {
    expect(land(world([box(TEX.STEEL)]), 10)[0].id).toBe(SOUND.STEP_METAL);
    expect(land(world([box(TEX.STEEL, 1, 50)], { scenery: 'beach' }), 10)[0].id).toBe(
      SOUND.STEP_SAND,
    );
  });

  it('sounds the same height the same under the moon’s gravity as on earth', () => {
    const h = 4;
    const moon = world([box(TEX.CONCRETE)], { gravity: 0.5 });
    const earth = world([box(TEX.CONCRETE)]);
    const slow = land(moon, Math.sqrt(2 * GRAVITY * 0.5 * h));
    const fast = land(earth, Math.sqrt(2 * GRAVITY * h));
    expect(slow).toHaveLength(3);
    slow.forEach((p, i) => {
      expect(p.id).toBe(fast[i].id);
      expect(p.gain!).toBeCloseTo(fast[i].gain!, 9);
      expect(p.rate!).toBeCloseTo(fast[i].rate!, 9);
    });
  });
});
