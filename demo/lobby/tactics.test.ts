// Tactics from the title page's Battle (lobby/tactics.ts): the chosen map mounted through
// mountTactics(), the lobby told once at the pause menu's Quit or after the end screen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { END_SCREEN } from '../../src/shared/constants/core';
import type { TacticsMatch, TacticsOptions } from '../rts/mount';
import { TACTICS_NEXT, playTactics } from './tactics';

/** A stand-in for mountTactics(): records its calls and fires the match's events on demand. */
const fakeMount = () => {
  const calls: { host: HTMLElement; opts: TacticsOptions }[] = [];
  const cbs: Record<string, ((r?: never) => void)[]> = { end: [], quit: [] };
  const destroy = vi.fn();
  const mountTactics = (host: HTMLElement, opts: TacticsOptions): TacticsMatch => {
    calls.push({ host, opts });
    return {
      on: ((ev: string, cb: () => void) => void cbs[ev].push(cb)) as unknown as TacticsMatch['on'],
      ready: Promise.resolve(),
      destroy,
      debug: {},
    };
  };
  const fire = (ev: 'end' | 'quit') => cbs[ev].forEach(cb => cb());
  return { calls, fire, destroy, load: () => Promise.resolve({ mountTactics }) };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('removeEventListener', vi.fn());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('tactics from the Battle lobby', () => {
  it.each(['highline', 'tranquility', 'landfall', 'seraphfall'])(
    'mounts the tactics on %s, the map chosen',
    async map => {
      const f = fakeMount();
      const host = {} as HTMLElement;
      playTactics(host, map, () => {}, f.load);
      await vi.runAllTimersAsync();
      expect(f.calls).toEqual([{ host, opts: { map, next: TACTICS_NEXT } }]);
    },
  );

  it('goes back to the lobby once at Quit, the match taken down', async () => {
    const f = fakeMount();
    const leave = vi.fn();
    playTactics({} as HTMLElement, 'highline', leave, f.load);
    await vi.runAllTimersAsync();
    f.fire('quit');
    f.fire('quit');
    expect(leave).toHaveBeenCalledTimes(1);
    expect(f.destroy).toHaveBeenCalledTimes(1);
  });

  it('goes back to the lobby after the end screen', async () => {
    const f = fakeMount();
    const leave = vi.fn();
    playTactics({} as HTMLElement, 'landfall', leave, f.load);
    await vi.runAllTimersAsync();
    f.fire('end');
    await vi.advanceTimersByTimeAsync(END_SCREEN * 1000 - 1);
    expect(leave).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(leave).toHaveBeenCalledTimes(1);
    expect(f.destroy).toHaveBeenCalledTimes(1);
  });

  it('mounts nothing when the lobby leaves before the chunk is in', async () => {
    const f = fakeMount();
    const leave = vi.fn();
    const stop = playTactics({} as HTMLElement, 'highline', leave, f.load);
    stop();
    await vi.runAllTimersAsync();
    expect(f.calls).toEqual([]);
    expect(leave).not.toHaveBeenCalled();
  });
});
