// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SocketLike } from '../../shared/types';
import type * as Render from '../render';
import { tinyFps } from './entry';

// The renderer's builds (warmSteps()) are left out, as in index.test.ts.
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
}));

let box: HTMLElement;
let sock: SocketLike;
let game: ReturnType<typeof tinyFps>;

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.exitPointerLock = () => {};
  box = document.createElement('div');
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

/** The pause menu's Character once the roster of an unranked room mounted its scene. */
const character = async (ranked: boolean) => {
  game = tinyFps(box, { name: 'Ann', socket: sock, mode: 'ctf', ranked });
  sock.onmessage!({ data: JSON.stringify({ t: 'roster', you: 0, mode: 'ctf', players: [] }) });
  return vi.waitFor(() => {
    const b = [...box.querySelectorAll('*')]
      .flatMap(e => [...(e.shadowRoot?.querySelectorAll<HTMLElement>('.pm button') ?? [])])
      .find(e => e.textContent === 'Character');
    expect(b).toBeDefined();
    return b!;
  }, 20_000);
};

// The offensive (the user, 2026-12-21): the conquest's page, on a tactics room that is not ranked.
it("hides the pause menu's Character on the conquest's page, even in an unranked room", async () => {
  expect((await character(true)).hidden).toBe(true);
});

it('keeps it on any other page', async () => {
  expect((await character(false)).hidden).toBe(false);
});
