// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BossKind } from '../../shared/boss/kinds';
import type { SocketLike } from '../../shared/types';
import type * as Kit from '../kaze/kit';
import type * as Render from '../render';
import type * as Weapons from '../weapons/kit';
import type * as Entry from './entry';

// The renderer's builds (warmSteps()) are left out, as in index.test.ts.
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
}));

/** Kazehime's chunk (kaze/kit.ts) is loaded behind the loading screen of her fight, and of no other. */
describe('the boss a page fights and Kazehime’s chunk', () => {
  let game: ReturnType<typeof Entry.tinyFps>;
  let entry: typeof Entry;
  let kazeKit: typeof Kit.kazeKit;
  let weaponsReady: typeof Weapons.weaponsReady;

  beforeEach(async () => {
    vi.resetModules();
    entry = await import('./entry');
    ({ kazeKit } = await import('../kaze/kit'));
    ({ weaponsReady } = await import('../weapons/kit'));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    document.exitPointerLock = () => {};
  });
  afterEach(() => {
    game.destroy();
    vi.restoreAllMocks();
  });
  const open = (boss: BossKind, map: string) => {
    const socket: SocketLike = {
      ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
      send: () => {},
      close: () => {},
    };
    game = entry.tinyFps(document.createElement('div'), {
      ...{ name: 'Ann', socket, mode: 'boss', boss, map },
    });
  };

  it('her own fight loads it, with its steps to build her', async () => {
    open('kazehime', 'seraphfall');
    await vi.waitFor(() => expect(kazeKit.steps).toBeDefined(), 20_000);
    expect(kazeKit.on).toBeDefined();
  });

  it('the Jarl’s does not', async () => {
    open('jarl', 'landfall');
    await vi.waitFor(() => expect(weaponsReady()).toBe(true), 20_000);
    await new Promise(done => setTimeout(done, 500));
    expect(kazeKit.steps).toBeUndefined();
  });
});
