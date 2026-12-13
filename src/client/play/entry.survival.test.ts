// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEAM_COLOR } from '../../shared/constants/core';
import type { GameMode } from '../../shared/mode';
import type { SocketLike } from '../../shared/types';
import type * as Render from '../render';
import type * as Kit from '../survival/kit';
import type * as Weapons from '../weapons/kit';
import type * as Entry from './entry';

// The renderer's builds (warmSteps()) are left out, as in index.test.ts.
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
}));

/** Survival's chunk is loaded for that game alone (survival/kit.ts). */
describe('the game a page plays and survival’s chunk', () => {
  let sock: SocketLike;
  let game: ReturnType<typeof Entry.tinyFps>;
  let entry: typeof Entry;
  let broodReady: typeof Kit.broodReady;
  let weaponsReady: typeof Weapons.weaponsReady;

  beforeEach(async () => {
    // A page of its own: the setup's chunks are not in these modules.
    vi.resetModules();
    entry = await import('./entry');
    ({ broodReady } = await import('../survival/kit'));
    ({ weaponsReady } = await import('../weapons/kit'));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    document.exitPointerLock = () => {};
    sock = {
      ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
      send: () => {},
      close: () => {},
    };
  });
  afterEach(() => {
    game.destroy();
    vi.restoreAllMocks();
  });
  const open = (mode: GameMode) => {
    game = entry.tinyFps(document.createElement('div'), { name: 'Ann', socket: sock, mode });
  };
  /** The weapons' chunk is in, the last thing the scene loads before survival's, and time for that one. */
  const wait = async () => {
    await vi.waitFor(() => expect(weaponsReady()).toBe(true), 20_000);
    await new Promise(done => setTimeout(done, 500));
  };

  it.each(['ctf', 'deathmatch'] as const)('a %s never loads it', async mode => {
    open(mode);
    await wait();
    expect(broodReady()).toBe(false);
  });

  it('survival loads it', async () => {
    open('survival');
    await vi.waitFor(() => expect(broodReady()).toBe(true), 20_000);
  });

  it('a page that joins a survival room loads it when the roster says so', async () => {
    open('ctf');
    await wait();
    expect(broodReady()).toBe(false);
    const players = [{ id: 0, name: 'Ann', team: 0, color: TEAM_COLOR[0] }];
    sock.onmessage!({
      data: JSON.stringify({ t: 'roster', you: 0, mode: 'survival', players }),
    });
    await vi.waitFor(() => expect(broodReady()).toBe(true), 20_000);
  });

  // 2026-12-13: the hands survival's warm-up keeps are some 50 MB no other game needs.
  it('gives up the hands it keeps when the page goes on in another mode', async () => {
    const { arms } = await import('../weapons/kit');
    const { WARM_HANDS } = await import('../survival/data');
    open('survival');
    await vi.waitFor(() => expect(weaponsReady()).toBe(true), 20_000);
    const asked = vi.spyOn(arms, 'keepHands');
    await vi.waitFor(() => expect(asked).toHaveBeenCalledWith(WARM_HANDS), 20_000);
    sock.onmessage!({
      data: JSON.stringify({ t: 'roster', you: 0, mode: 'ctf', players: [] }),
    });
    await wait();
    expect(asked).toHaveBeenLastCalledWith(0);
  });
});
