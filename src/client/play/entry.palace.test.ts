// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PALACE_KEY } from '../../shared/palace/data';
import type { SocketLike } from '../../shared/types';
import type * as Caves from '../caves/kit';
import type * as Kit from '../guards/kit';
import type * as Render from '../render';
import type * as Weapons from '../weapons/kit';
import type * as Entry from './entry';

// The renderer's builds (warmSteps()) are left out, as in index.test.ts.
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
}));

/** The guards' chunk (guards/kit.ts) is loaded behind the loading screen of the Dictator's fight, and of no other map's but the caves'. */
describe('the palace and its guards’ chunk', () => {
  let game: ReturnType<typeof Entry.tinyFps>;
  let entry: typeof Entry;
  let guardsKit: typeof Kit.guardsKit;
  let cavesKit: typeof Caves.cavesKit;
  let weaponsReady: typeof Weapons.weaponsReady;

  beforeEach(async () => {
    vi.resetModules();
    entry = await import('./entry');
    ({ guardsKit } = await import('../guards/kit'));
    ({ cavesKit } = await import('../caves/kit'));
    ({ weaponsReady } = await import('../weapons/kit'));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    document.exitPointerLock = () => {};
    // The entry's whole tree imported afresh: past the 10 s of a hook on a busy machine.
  }, 60_000);
  afterEach(() => {
    game.destroy();
    vi.restoreAllMocks();
  });
  const open = (map: string, more: object) => {
    const socket: SocketLike = {
      ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
      send: () => {},
      close: () => {},
    };
    game = entry.tinyFps(document.createElement('div'), { name: 'Ann', socket, map, ...more });
  };

  it('his fight loads it, and nothing of the caves’', async () => {
    open(PALACE_KEY, { mode: 'boss' });
    await vi.waitFor(() => expect(guardsKit.guard).toBeDefined(), 20_000);
    expect(guardsKit.createHalberds).toBeDefined();
    expect(cavesKit).toEqual({});
  });

  it.each([
    ['the Jarl’s fight', 'landfall', { mode: 'boss', boss: 'jarl' }],
    ['another map', 'highline', { mode: 'ctf' }],
  ] as const)('%s does not', async (_, map, more) => {
    open(map, more);
    await vi.waitFor(() => expect(weaponsReady()).toBe(true), 20_000);
    await new Promise(done => setTimeout(done, 500));
    expect(guardsKit).toEqual({});
  });
});
