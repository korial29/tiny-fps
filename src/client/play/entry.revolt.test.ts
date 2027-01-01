// @vitest-environment jsdom
// The insurgent city's maps come in a chunk (shared/revolt/load.ts): a page waits for them, whether it opens on the
// city, joins a room that plays it, or is told of it mid-session; it never mounts another map in their place.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SocketLike } from '../../shared/types';
import type { WorldDef } from '../../shared/world';
import type * as Registry from '../../shared/revolt/registry';
import { LOST } from '../hud/loading';
import type * as Render from '../render';
import { tinyFps } from './entry';

const chunk = vi.hoisted(() => ({
  in: false,
  asked: 0,
  come: () => {},
  fail: () => {},
  load: undefined as Promise<void> | undefined,
}));
const drawn = vi.hoisted(() => vi.fn((_: unknown) => new Promise<never>(() => {})));
vi.mock('../render', async importOriginal => ({
  ...(await importOriginal<typeof Render>()),
  warmSteps: () => [],
  decor: drawn,
}));
vi.mock('../../shared/revolt/registry', async importOriginal => {
  const real = await importOriginal<typeof Registry>();
  return { ...real, revoltMaps: () => (chunk.in ? real.revoltMaps() : undefined) };
});
vi.mock('../../shared/revolt/load', () => ({
  loadRevolt: () =>
    (chunk.load ??= new Promise<void>((come, fail) => {
      chunk.asked++;
      chunk.come = () => {
        chunk.in = true;
        come();
      };
      chunk.fail = () => {
        chunk.load = undefined;
        fail(new TypeError('Failed to fetch dynamically imported module'));
      };
    })),
}));

let box: HTMLElement;
let sock: SocketLike;
let game: ReturnType<typeof tinyFps> | undefined;
let closed = false;

const open = (map: string) => {
  game = tinyFps(box, { name: 'Ann', socket: sock, map, mode: 'deathmatch' });
};
const told = (map: string, next?: string) =>
  sock.onmessage!({
    data: JSON.stringify({
      t: 'roster',
      you: 0,
      host: 0,
      map,
      mode: 'deathmatch',
      next,
      players: [],
    }),
  });
const scenes = () => drawn.mock.calls.map(c => (c[0] as WorldDef).scenery ?? 'city');
const text = () => [...box.children].map(c => c.shadowRoot?.textContent ?? '').join(' ');
const settle = () => new Promise(r => setTimeout(r, 30));

beforeEach(async () => {
  const { readyRevolt } = await import('../../shared/revolt/ready');
  readyRevolt();
  Object.assign(chunk, { in: false, asked: 0, load: undefined });
  drawn.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  document.exitPointerLock = () => {};
  box = document.createElement('div');
  closed = false;
  sock = {
    ...{ binaryType: '', onopen: null, onclose: null, onmessage: null },
    send: () => {},
    close: () => (closed = true),
  };
});
afterEach(() => {
  game?.destroy();
  vi.restoreAllMocks();
});

it('waits for the chunk when it opens on the city', async () => {
  open('revolt');
  await settle();
  expect(scenes()).toEqual([]);
  chunk.come();
  await settle();
  expect(scenes()).toEqual(['revolt']);
  expect(text()).toContain('The Insurgent City');
});

it('waits for it when the room joined plays the city, or its host goes on to it', async () => {
  open('highline');
  await settle();
  expect(scenes()).toEqual(['city']);
  expect(chunk.asked).toBe(0);
  told('revolt');
  await settle();
  expect(scenes()).toEqual(['city']);
  chunk.come();
  await settle();
  expect(scenes()).toEqual(['city', 'revolt']);
});

it('asks for it as soon as the host picks it for the next match', async () => {
  open('highline');
  told('highline', 'revolt');
  expect(chunk.asked).toBe(1);
  chunk.come();
  await settle();
  told('revolt');
  expect(scenes().at(-1)).toBe('revolt');
});

it('goes on to the map that replaced the city while its chunk was on its way', async () => {
  open('highline');
  told('revolt');
  told('tranquility');
  chunk.come();
  await settle();
  expect(scenes()).toEqual(['city', 'moon']);
});

it('says the city did not load, leaves the room and mounts no other map', async () => {
  open('highline');
  await settle();
  drawn.mockClear();
  told('revolt');
  chunk.fail();
  await vi.waitFor(() => expect(text()).toContain(LOST), 20_000);
  expect(text()).toContain('The Insurgent City');
  expect(drawn).not.toHaveBeenCalled();
  expect(closed).toBe(true);
});

it('tries again for the match after a pick whose chunk failed', async () => {
  open('highline');
  told('highline', 'revolt');
  chunk.fail();
  await settle();
  told('revolt');
  expect(chunk.asked).toBe(2);
  chunk.come();
  await settle();
  expect(scenes().at(-1)).toBe('revolt');
});
