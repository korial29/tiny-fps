// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SocketLike } from '../../shared/types';
import { LOST } from '../hud/loading';
import type * as Render from '../render';
import { tinyFps } from './entry';

// The map's chunk is gone from the site, as after a deploy (2026-12-24).
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
  decor: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
}));

let box: HTMLElement;
let sock: SocketLike;
let game: ReturnType<typeof tinyFps>;
const close = vi.fn();

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.exitPointerLock = () => {};
  box = document.createElement('div');
  sock = {
    ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
    send: () => {},
    close,
  };
  game = tinyFps(box, { name: 'Ann', socket: sock, map: 'seraphfall' });
});
afterEach(() => {
  game.destroy();
  vi.restoreAllMocks();
});

it('says the map did not load and offers to reload, never a match without it', async () => {
  const text = () => box.firstElementChild!.shadowRoot!.textContent;
  await vi.waitFor(() => expect(text()).toContain(LOST), 20_000);
  // Past the scene's own start: no game under the screen, and the room is left.
  await new Promise(r => setTimeout(r, 400));
  expect(box.children).toHaveLength(1);
  expect(box.querySelector('canvas')).toBeNull();
  expect(box.firstElementChild!.shadowRoot!.querySelector('button')!.textContent).toBe('Reload');
  expect(close).toHaveBeenCalled();
  expect(sock.onmessage).toBeNull();
});
