// Tactics from the title page's Battle (lobby/tactics.ts): the chosen map mounted through
// mountTactics(), the lobby told once at the pause menu's Quit or after the end screen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { END_SCREEN } from '../../src/shared/constants/core';
import type { RemoteOptions, TacticsMatch, TacticsOptions } from '../rts/mount';
import type { TacticsLink } from '../rts/link/types';
import { OPEN_MAPS, TACTICS_NEXT, playTactics } from './tactics';

/** A stand-in for mountTactics(): records its calls and fires the match's events on demand. */
const fakeMount = () => {
  const calls: { host: HTMLElement; opts: TacticsOptions; link?: TacticsLink }[] = [];
  const links: RemoteOptions[] = [];
  const cbs: Record<string, ((r?: never) => void)[]> = { end: [], quit: [] };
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
  const fire = (ev: 'end' | 'quit') => cbs[ev].forEach(cb => cb());
  const socketLink = (o: RemoteOptions) => {
    links.push(o);
    return { remote: o.url } as unknown as TacticsLink;
  };
  return {
    calls,
    links,
    fire,
    destroy,
    load: { load: () => Promise.resolve({ mountTactics, socketLink }) },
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
});

describe('tactics from the Battle lobby', () => {
  it.each(['highline', 'tranquility', 'landfall', 'seraphfall'])(
    'mounts the tactics on %s, the map chosen',
    async map => {
      const f = fakeMount();
      const host = {} as HTMLElement;
      playTactics(host, map, () => {}, f.load);
      await vi.runAllTimersAsync();
      const open = OPEN_MAPS.has(map) ? { open: expect.any(Number) as number } : {};
      expect(f.calls).toEqual([{ host, opts: { map, next: TACTICS_NEXT, ...open } }]);
    },
  );

  it('plays the map’s own when the open maps’ chunk does not come, and on a server’s room', async () => {
    const f = fakeMount();
    const lost = () => Promise.reject(new Error('offline'));
    playTactics({} as HTMLElement, 'highline', () => {}, { ...f.load, generators: lost });
    playTactics({} as HTMLElement, 'highline', () => {}, { ...f.load, url: 'ws://x/r' });
    await vi.runAllTimersAsync();
    expect(f.calls.map(c => c.opts.open)).toEqual([undefined, undefined]);
  });

  it.each(['tranquility', 'landfall'])(
    'draws an open %s for the solo Battle, its own map without the generators (the user, 2026-12-22)',
    async map => {
      const f = fakeMount();
      const lost = () => Promise.reject(new Error('offline'));
      playTactics({} as HTMLElement, map, () => {}, f.load);
      playTactics({} as HTMLElement, map, () => {}, { ...f.load, generators: lost });
      await vi.runAllTimersAsync();
      const told = f.calls.map(c => [c.opts.map, typeof c.opts.open]).sort();
      expect(told).toEqual([
        [map, 'number'],
        [map, 'undefined'],
      ]);
    },
  );

  it('never plays the hand-made Seraphfall (the user, 2026-12-22): its open map, or Highline', async () => {
    const f = fakeMount();
    const lost = () => Promise.reject(new Error('offline'));
    playTactics({} as HTMLElement, 'seraphfall', () => {}, f.load);
    playTactics({} as HTMLElement, 'seraphfall', () => {}, { ...f.load, generators: lost });
    playTactics({} as HTMLElement, 'seraphfall', () => {}, { ...f.load, url: 'ws://x/r' });
    await vi.runAllTimersAsync();
    const got = f.calls.map(({ opts }) => [opts.map, typeof opts.open]);
    expect(got.sort()).toEqual([
      ['highline', 'undefined'],
      ['highline', 'undefined'],
      ['seraphfall', 'number'],
    ]);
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
    playTactics({} as HTMLElement, 'landfall', () => {}, { ...f.load, url, name: 'Ann' });
    await vi.runAllTimersAsync();
    expect(f.links).toEqual([{ url, map: 'landfall' }]);
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0].opts).toEqual({ map: 'landfall', next: TACTICS_NEXT, name: 'Ann' });
    expect(f.calls[0].link).toEqual({ remote: url });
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
