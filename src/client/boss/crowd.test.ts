import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Renderer } from '../render/types';
import { crowdDriver } from './crowd';
import type { Excitement } from './excite';
import type { Stir } from './data';

describe('the palace crowd driver', () => {
  afterEach(() => vi.restoreAllMocks());

  it('hands the renderer the level, and the wave from the win on the frame clock', () => {
    let heard: ((stir: Stir, now: number) => void) | undefined;
    const excite = {
      level: (now: number) => (now > 100 ? 1 : 0.15),
      on: f => void (heard = f),
    } as Excitement;
    const calls: [number, number | undefined][] = [];
    const rd = { setCrowd: (e, o) => void calls.push([e, o]) } as Renderer;
    const drive = crowdDriver(excite);
    vi.spyOn(performance, 'now').mockReturnValue(50_000);
    drive(rd, 20);
    heard!('hit', 50);
    drive(rd, 20);
    expect(calls).toEqual([
      [0.15, undefined],
      [0.15, undefined],
    ]);
    // Won at 101 s of the excitement's clock, seen at 103 s: the wave started 2 s ago on the frame's.
    heard!('win', 101);
    vi.spyOn(performance, 'now').mockReturnValue(103_000);
    drive(rd, 40);
    expect(calls[2]).toEqual([1, 38]);
  });
});
