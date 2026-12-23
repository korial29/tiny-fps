// Tactics from the title page's Battle (lobby/tactics.ts): the chosen map mounted through
// mountTactics(), the lobby told once at the pause menu's Quit or after the end screen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { END_SCREEN } from '../../src/shared/constants/core';
import { MAP_LOST, OTHER_WORLD } from '../../src/shared/tactics/open';
import type { Met, RemoteOptions, TacticsMatch, TacticsOptions } from '../rts/mount';
import type { TacticsLink } from '../rts/link/types';
import { LOST_SHOWN } from './lost';
import { TACTICS_NEXT, playTactics } from './tactics';

/** A stand-in for mountTactics(): records its calls and fires the match's events on demand. */
const fakeMount = () => {
  const calls: { host: HTMLElement; opts: TacticsOptions; link?: TacticsLink }[] = [];
  const links: RemoteOptions[] = [];
  const cbs: Record<string, ((r?: never) => void)[]> = { end: [], quit: [], fail: [] };
  const destroy = vi.fn();
  const mountTactics = (
    host: HTMLElement,
    opts: TacticsOptions,
    link?: TacticsLink,
  ): TacticsMatch => {
    calls.push({ host, opts, ...(link ? { link } : {}) });
    return {
      on: ((ev: string, cb: () => void) => void cbs[ev].push(cb)) as unknown as TacticsMatch['on'],
      ready: Promise.resolve(),
      destroy,
      debug: {},
    };
  };
  const fire = (ev: 'end' | 'quit' | 'fail') => cbs[ev].forEach(cb => cb());
  /** The room met plays Landfall, whatever the page asked. */
  const meetRoom = (o: RemoteOptions) => {
    links.push(o);
    return Promise.resolve({ map: 'landfall', open: 5, url: o.url } as unknown as Met);
  };
  const socketLink = (met: Met) => ({ met, destroy }) as unknown as TacticsLink;
  return {
    calls,
    links,
    fire,
    destroy,
    load: { load: () => Promise.resolve({ mountTactics, meetRoom, socketLink }) },
  };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('removeEventListener', vi.fn());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('tactics from the Battle lobby', () => {
  it.each(['highline', 'tranquility', 'landfall', 'seraphfall'])(
    'mounts the tactics on %s, the map chosen',
    async map => {
      const f = fakeMount();
      const host = {} as HTMLElement;
      playTactics(host, map, () => {}, f.load);
      await vi.runAllTimersAsync();
      const open = expect.any(Number) as number;
      expect(f.calls).toEqual([{ host, opts: { map, next: TACTICS_NEXT, open } }]);
    },
  );

  it('draws a new open map each match', async () => {
    const f = fakeMount();
    playTactics({} as HTMLElement, 'landfall', () => {}, f.load);
    playTactics({} as HTMLElement, 'landfall', () => {}, f.load);
    await vi.runAllTimersAsync();
    expect(f.calls[0].opts.open).not.toBe(f.calls[1].opts.open);
  });

  // Before 2026-12-23 the hand-made map was played without a word.
  it.each([
    ['the generators’ chunk', { generators: () => Promise.reject(new Error('offline')) }],
    ['the tactics’ chunk', { load: () => Promise.reject(new Error('offline')) }],
  ])('plays no other map when %s does not come: says so, then the lobby', async (_, lost) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const f = fakeMount();
    const [leave, untell] = [vi.fn(), vi.fn()];
    const tell = vi.fn(() => untell);
    playTactics({} as HTMLElement, 'landfall', leave, { ...f.load, ...lost, tell });
    await vi.advanceTimersByTimeAsync(LOST_SHOWN * 1000 - 1);
    expect(tell).toHaveBeenCalledExactlyOnceWith({}, MAP_LOST);
    expect(f.calls).toEqual([]);
    expect(leave).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(leave).toHaveBeenCalledTimes(1);
    expect(untell).toHaveBeenCalledTimes(1);
  });

  it('waits for a chunk that is late, and asks once more for the tactics’ when it fails', async () => {
    const f = fakeMount();
    const late = () => new Promise<void>(r => setTimeout(r, 60_000));
    const load = vi.fn(f.load.load).mockRejectedValueOnce(new Error('offline'));
    playTactics({} as HTMLElement, 'landfall', () => {}, { load, generators: late });
    await vi.advanceTimersByTimeAsync(59_000);
    expect(f.calls).toEqual([]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(load).toHaveBeenCalledTimes(2);
    expect(f.calls[0].opts).toMatchObject({ map: 'landfall', open: expect.any(Number) as number });
  });

  it('tells why a server’s room cannot be played, and mounts nothing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const f = fakeMount();
    const tell = vi.fn(() => () => {});
    const load = async () => ({
      ...(await f.load.load()),
      meetRoom: () => Promise.reject(new Error(OTHER_WORLD)),
    });
    playTactics({} as HTMLElement, 'landfall', () => {}, { load, url: 'ws://x/r', tell });
    await vi.runAllTimersAsync();
    expect(tell).toHaveBeenCalledExactlyOnceWith({}, OTHER_WORLD);
    expect(f.calls).toEqual([]);
  });

  it('hands the match the level chosen for the AI commander', async () => {
    const f = fakeMount();
    playTactics({} as HTMLElement, 'highline', () => {}, { ...f.load, skill: 2 });
    await vi.runAllTimersAsync();
    expect(f.calls[0].opts).toMatchObject({ map: 'highline', next: TACTICS_NEXT, foeSkill: 2 });
  });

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

  it('plays a server’s room through its socket link, under the player’s name', async () => {
    const f = fakeMount();
    const url = 'ws://localhost:8787/ann-1234?mode=tactics&map=landfall';
    // The page's own choice, Highline, is not the room's map.
    playTactics({} as HTMLElement, 'highline', () => {}, { ...f.load, url, name: 'Ann' });
    await vi.runAllTimersAsync();
    expect(f.links).toEqual([{ url }]);
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0].opts).toEqual({ map: 'landfall', next: TACTICS_NEXT, name: 'Ann' });
    expect(f.calls[0].link).toMatchObject({ met: { url, open: 5 } });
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
