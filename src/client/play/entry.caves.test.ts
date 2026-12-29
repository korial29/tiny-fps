// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SocketLike } from '../../shared/types';
import { LOST } from '../hud/loading';
import type * as Render from '../render';
import { tinyFps } from './entry';

// The caves' map is gone from the site, as after a deploy; the scenery of any other map would load.
const drawn = vi.hoisted(() => vi.fn(() => new Promise<never>(() => {})));
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
  decor: drawn,
}));
vi.mock('../../shared/caves/registry', () => ({
  cavesLevel: () => undefined,
  cavesHost: () => undefined,
}));
vi.mock('../../shared/caves/load', () => ({
  loadCaves: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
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
  game = tinyFps(box, { name: 'Ann', socket: sock, map: 'caves', mode: 'survival' });
});
afterEach(() => {
  game.destroy();
  vi.restoreAllMocks();
});

it('says the caves did not load, and never mounts another map in their place', async () => {
  const text = () => box.firstElementChild?.shadowRoot?.textContent ?? '';
  await vi.waitFor(() => expect(text()).toContain(LOST), 20_000);
  expect(drawn).not.toHaveBeenCalled();
  expect(box.querySelector('canvas')).toBeNull();
});

it('takes the pointer with the click that leads to them: no menu before the first play (the user, 2026-12-29)', () => {
  const lock = vi.fn(() => Promise.resolve());
  const open = (goal?: 'escape') => {
    const into = document.createElement('div');
    into.requestPointerLock = lock;
    tinyFps(into, {
      name: 'Ann',
      socket: { ...sock },
      map: 'caves',
      mode: 'survival',
      goal,
    }).destroy();
    return lock.mock.calls.length;
  };
  expect(open()).toBe(0);
  expect(open('escape')).toBe(1);
});
