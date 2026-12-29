import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type * as Registry from '../shared/caves/registry';
import type { SocketLike } from '../shared/types';
import { localSocket } from './index';

// The caves' chunk (shared/room/caves/load.ts) still on its way: `come` and `fail` end its load.
const chunk = vi.hoisted(() => ({ in: false, come: () => {}, fail: () => {} }));
vi.mock('../shared/caves/registry', async importOriginal => {
  const real = await importOriginal<typeof Registry>();
  return { ...real, cavesHost: () => (chunk.in ? real.cavesHost() : undefined) };
});
vi.mock('../shared/room/caves/load', () => ({
  loadCavesHost: () =>
    new Promise<void>((come, fail) => {
      chunk.come = () => {
        chunk.in = true;
        come();
      };
      chunk.fail = () => fail(new TypeError('Failed to fetch dynamically imported module'));
    }),
}));

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
let sock: SocketLike;
let rosters = 0;
let closed = false;
let n = 0;

beforeEach(async () => {
  // The registry's own host, as the tests' setup would load it.
  const { readyCaves } = await import('../shared/room/caves/ready');
  readyCaves();
  [rosters, closed, chunk.in] = [0, false, false];
  sock = localSocket(`caves${n++}`, { map: 'caves', mode: 'survival', escape: true });
  sock.onopen = () => sock.send(JSON.stringify({ t: 'join', name: 'a' }));
  sock.onmessage = ({ data }) => (rosters += +(typeof data === 'string' && /roster/.test(data)));
  sock.onclose = () => (closed = true);
  await pause(60);
});
afterEach(() => sock.close());

it('makes the room of the caves once their chunk is in, the join that came before it kept', async () => {
  expect(rosters).toBe(0);
  chunk.come();
  await vi.waitFor(() => expect(rosters).toBeGreaterThan(0), 5000);
  expect(closed).toBe(false);
});

it('closes when their chunk does not load', async () => {
  chunk.fail();
  await vi.waitFor(() => expect(closed).toBe(true), 5000);
  expect(rosters).toBe(0);
});
