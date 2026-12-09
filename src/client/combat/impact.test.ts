import { describe, expect, it, vi } from 'vitest';
import { FLAK_PELLET, FLAK_SHARD } from '../../shared/flak/constants';
import { ROOFTOPS } from '../../shared/map';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';
import { IMPACT } from '../sfx/surface/data';
import type { Burst } from './balls';
import { burstAll } from './bursts';
import { landed } from './flak';
import { struck } from './impact';

/** A steel wall whose face looks to -x at x = 2, and a wooden floor under y = 0 beyond it. */
const WORLD = build({
  ...ROOFTOPS,
  relief: undefined,
  brushes: [
    { min: [2, -1, -4], max: [3, 4, 4], top: TEX.STEEL, side: TEX.STEEL },
    { min: [5, -1, -4], max: [9, 0, 4], top: TEX.WOOD, side: TEX.WOOD },
  ],
});
/** A plasma ball (power 1) that burst `at`, flying along `d`. */
const ball = (at: Vec3, d?: Vec3): Burst => [at, 1, 1, d];
const ON_WALL = ball([1.88, 1, 0], [1, 0, 0]);
const ON_FLOOR = ball([7, 0.12, 0], [0, -1, 0]);
const IN_AIR = ball([0, 1, 0], [1, 0, 0]);
const ON_BODY = ball([1, 1, 0]);

const run = (bursts: Burst[], times: number[] = [0]) => {
  const audio = { play: vi.fn() };
  const tracer = {
    blast: vi.fn(),
    impact: vi.fn(),
    burst: vi.fn(),
    smoke: vi.fn(),
    rockets: vi.fn(),
  } as never;
  const last = struck();
  for (const now of times) {
    burstAll(WORLD, audio, tracer, { quake: vi.fn() }, undefined, bursts, () => 1, now, last);
  }
  return audio.play.mock.calls as [number, Vec3, number, number][];
};
const ids = (calls: [number, ...unknown[]][]) => calls.map(c => c[0]);

describe('a shot bursting on the world', () => {
  it('plays its material’s impact once under the plasma’s splash, at the face', () => {
    const calls = run([ON_WALL]);
    expect(ids(calls)).toEqual([SOUND.SPLASH, SOUND.IMPACT_METAL]);
    expect(calls[1][1][0]).toBeCloseTo(2, 2);
    expect(calls[0][2]).toBe(IMPACT.SPLASH_ON_FACE);
    expect(ids(run([ON_FLOOR]))).toEqual([SOUND.SPLASH, SOUND.IMPACT_WOOD]);
  });

  it('plays none on a body or in the air, and the splash at its full level', () => {
    for (const b of [IN_AIR, ON_BODY]) {
      const calls = run([b]);
      expect(ids(calls)).toEqual([SOUND.SPLASH]);
      expect(calls[0][2]).toBe(0);
    }
  });

  it('plays one impact of a material within IMPACT.GAP, two materials apart, and varies the pitch', () => {
    expect(
      ids(run([ON_WALL, ON_WALL, ON_WALL])).filter(id => id === SOUND.IMPACT_METAL),
    ).toHaveLength(1);
    expect(ids(run([ON_WALL, ON_FLOOR])).filter(id => id !== SOUND.SPLASH)).toEqual([
      SOUND.IMPACT_METAL,
      SOUND.IMPACT_WOOD,
    ]);
    const later = run([ON_WALL], [0, IMPACT.GAP * 1000 - 1, IMPACT.GAP * 1000, 100]).filter(
      c => c[0] === SOUND.IMPACT_METAL,
    );
    expect(later).toHaveLength(3);
    const rates = later.map(c => c[3]);
    expect(new Set(rates).size).toBe(3);
    for (const r of rates) {
      expect(Math.abs(r - 1)).toBeLessThanOrEqual(IMPACT.PITCH + 1e-9);
    }
  });

  it('gives a flak spread on a wall one impact in place of the ping on metal, the ping elsewhere', () => {
    const play = (bursts: Burst[]) => {
      const audio = { play: vi.fn() };
      const rest = landed(WORLD, {}, audio, [], bursts, 0, { ping: -Infinity, n: 0 }, struck());
      return { rest, ids: ids(audio.play.mock.calls) };
    };
    const pellets: Burst[] = Array.from({ length: 8 }, (_, i) => [
      [1.88, 1, i * 0.1 - 0.4],
      FLAK_PELLET,
      1,
      [1, 0, 0],
    ]);
    expect(play(pellets).ids).toEqual([SOUND.IMPACT_METAL]);
    const wood: Burst = [[7, 0.12, 0], FLAK_SHARD, 1, [0, -1, 0]];
    expect(play([wood]).ids).toEqual([SOUND.IMPACT_WOOD, SOUND.FLAK_PING]);
    // In the air: the ping alone; a plasma ball is left for burstAll().
    expect(play([[[0, 1, 0], FLAK_SHARD, 1, [1, 0, 0]], ON_WALL])).toEqual({
      rest: [ON_WALL],
      ids: [SOUND.FLAK_PING],
    });
  });
});
