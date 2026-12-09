import { describe, expect, it } from 'vitest';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import type { Audio } from '../audio';
import { createWind } from './index';

const player = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});

/** The wind on a fake Audio: the settings of its two loops, rush first, whistle second. */
const setup = () => {
  const loops: [number, number][][] = [];
  const audio = {
    loop: () => {
      const log: [number, number][] = [];
      loops.push(log);
      return { set: (v: number, r: number) => void log.push([v, r]) };
    },
  } as unknown as Audio;
  return { wind: createWind(audio), rush: loops[0], whistle: loops[1] };
};

describe('wind', () => {
  it('is silent at rest', () => {
    const { wind, rush, whistle } = setup();
    wind(player());
    expect(rush[0][0]).toBe(0);
    expect(whistle[0][0]).toBe(0);
  });

  it('rushes louder and higher from a run to a sprint, a dash and a fall', () => {
    const { wind, rush } = setup();
    for (const p of [
      player({ vx: 6 }),
      player({ vx: 9 }),
      player({ vx: 16 }),
      player({ vy: -22 }),
    ]) {
      wind(p);
    }
    for (let i = 1; i < 4; i++) {
      expect(rush[i][0]).toBeGreaterThan(rush[i - 1][0]);
      expect(rush[i][1]).toBeGreaterThan(rush[i - 1][1]);
    }
  });

  it('whistles at a dash, not at a sprint', () => {
    const { wind, whistle } = setup();
    wind(player({ vx: 9 }));
    wind(player({ vx: 16 }));
    expect(whistle[0][0]).toBe(0);
    expect(whistle[1][0]).toBeGreaterThan(0);
  });

  it('buffets the level along a straight run at a constant speed', () => {
    const { wind, rush } = setup();
    for (let i = 0; i < 120; i++) {
      wind(player({ vx: 16, x: (i * 16) / 60 }));
    }
    const levels = rush.slice(1).map(([v]) => v);
    expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(0.05);
  });

  it('adds no buffet distance for a teleport of more than 2 m', () => {
    const run = (jump: number) => {
      const { wind, rush } = setup();
      wind(player({ vx: 16, x: 0 }));
      wind(player({ vx: 16, x: jump }));
      wind(player({ vx: 16, x: jump + 0.1 }));
      return rush[2][0];
    };
    expect(run(50)).toBeCloseTo(run(1000), 10);
    // The same frames without the leap agree with a leap of nothing but the last step.
    const { wind, rush } = setup();
    wind(player({ vx: 16, x: 0 }));
    wind(player({ vx: 16, x: 0 }));
    wind(player({ vx: 16, x: 0.1 }));
    expect(run(50)).toBeCloseTo(rush[2][0], 10);
  });
});
