import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ServerText } from '../shared/protocol/text';
import type * as Registry from '../shared/revolt/registry';
import type { Rules, SocketLike } from '../shared/types';
import { localSocket } from './index';

// The insurgent city's chunk (shared/revolt/load.ts) still on its way: `come` and `fail` end its load.
const chunk = vi.hoisted(() => ({ in: false, come: () => {}, fail: () => {} }));
vi.mock('../shared/revolt/registry', async importOriginal => {
  const real = await importOriginal<typeof Registry>();
  return { ...real, revoltMaps: () => (chunk.in ? real.revoltMaps() : undefined) };
});
vi.mock('../shared/revolt/load', () => ({
  loadRevolt: () =>
    new Promise<void>((come, fail) => {
      chunk.come = () => {
        chunk.in = true;
        come();
      };
      chunk.fail = () => fail(new TypeError('Failed to fetch dynamically imported module'));
    }),
}));

const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const open: SocketLike[] = [];
let n = 0;

/** A tab in `room`, joined; `told` is its last roster. */
const tab = async (room: string, rules: Partial<Rules>) => {
  const sock = localSocket(room, rules);
  open.push(sock);
  const me = { sock, closed: false, told: undefined as (ServerText & { t: 'roster' }) | undefined };
  sock.onopen = () => sock.send(JSON.stringify({ t: 'join', name: 'a' }));
  sock.onmessage = ({ data }) => {
    const m = typeof data === 'string' ? (JSON.parse(data) as ServerText) : undefined;
    me.told = m?.t === 'roster' ? m : me.told;
  };
  sock.onclose = () => (me.closed = true);
  await pause(60);
  return {
    ...me,
    get: () => me,
    pick: (map: string) => sock.send(JSON.stringify({ t: 'map', map })),
  };
};

beforeEach(async () => {
  const { readyRevolt } = await import('../shared/revolt/ready');
  readyRevolt();
  chunk.in = false;
});
afterEach(() => open.splice(0).forEach(s => s.close()));

describe('the same-browser host of the insurgent city', () => {
  const city = { map: 'revolt', mode: 'deathmatch' } as const;

  it('makes its room once its chunk is in, the join that came before it kept', async () => {
    const a = await tab(`city${n++}`, city);
    expect(a.get().told).toBeUndefined();
    chunk.come();
    await vi.waitFor(() => expect(a.get().told?.map).toBe('revolt'), 5000);
    expect(a.get().closed).toBe(false);
  });

  it('closes when its chunk does not load', async () => {
    const a = await tab(`city${n++}`, city);
    chunk.fail();
    await vi.waitFor(() => expect(a.get().closed).toBe(true), 5000);
    expect(a.get().told).toBeUndefined();
  });

  it('takes the host’s pick of it once its chunk is in, his later pick winning', async () => {
    const a = await tab(`city${n++}`, { mode: 'deathmatch' });
    a.pick('revolt');
    await pause(20);
    expect(a.get().told).toMatchObject({ map: 'highline' });
    expect(a.get().told!.next).toBeUndefined();
    chunk.come();
    await vi.waitFor(() => expect(a.get().told!.next).toBe('revolt'), 5000);
    chunk.in = false;
    a.pick('tranquility');
    a.pick('revolt');
    a.pick('landfall');
    chunk.come();
    await pause(40);
    expect(a.get().told!.next).toBe('landfall');
  });

  it('keeps the map played when the chunk of the pick does not load', async () => {
    const a = await tab(`city${n++}`, { mode: 'deathmatch' });
    a.pick('revolt');
    await pause(20);
    chunk.fail();
    await pause(40);
    expect([a.get().told!.map, a.get().told!.next, a.get().closed]).toEqual([
      'highline',
      undefined,
      false,
    ]);
  });
});
