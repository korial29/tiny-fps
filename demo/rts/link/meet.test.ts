// The way into a server's tactics room (meet.ts; the user, 2026-12-23): the server's room draws an
// open map, tells its seed, and the page draws the same world from that word alone; a page or a
// room that does not agree never plays. The page's modules are loaded apart from the server's
// (vi.resetModules()), so each draws the map for itself, no cached one shared.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { queryRules } from '../../../src/server/query';
import { MATCH_OVER, tacticsRoom } from '../../../src/server/tactics';
import type { TacticsRoom } from '../../../src/server/tactics';
import type { ServerText } from '../../../src/shared/protocol/text';
import { TACTICS_MAPS } from '../../../src/shared/tactics/maps';
import { MAP_LOST, OTHER_WORLD, printOf } from '../../../src/shared/tactics/open';
import type { Conn, SocketLike } from '../../../src/shared/types';
import { build } from '../../../src/shared/world';
import type * as meet from './meet';
import type * as remote from './remote';
import { NO_SERVER } from './words';

let page: typeof meet & typeof remote;
beforeAll(async () => {
  vi.resetModules();
  page = { ...(await import('./meet')), ...(await import('./remote')) };
});

const rooms: TacticsRoom[] = [];
afterEach(() => rooms.splice(0).forEach(r => r.stop()));
const roomOf = (query: string) => {
  const rules = queryRules({}, new URLSearchParams(`mode=tactics&${query}`)).tactics!;
  const r = tacticsRoom(rules);
  rooms.push(r);
  return r;
};

/** A socket to `room` as the server's (src/server/index.ts): greeted at once, frames in a microtask. */
const wire = (room?: TacticsRoom, say?: unknown[]) => {
  const heard: ServerText[] = [];
  const ws: SocketLike = {
    binaryType: 'arraybuffer',
    onopen: null,
    onclose: null,
    onmessage: null,
    send: d => room!.receive(conn, d),
    close: vi.fn(() => room?.leave(conn)),
  };
  const conn: Conn = {
    send: data => {
      if (typeof data === 'string') {
        heard.push(JSON.parse(data) as ServerText);
      }
      queueMicrotask(() => ws.onmessage?.({ data }));
    },
  };
  const connect = () => {
    queueMicrotask(() => {
      ws.onopen?.();
      room?.match.room.connect(conn);
      room?.greet(conn);
      say?.forEach(m => conn.send(JSON.stringify(m)));
    });
    return ws;
  };
  return { ws, heard, connect };
};
const url = 'ws://x/r';
const rosterOf = (heard: ServerText[]) => {
  const r = heard.filter(m => m.t === 'roster').at(-1);
  return r?.t === 'roster' ? r : undefined;
};
/** `v` with its functions (Landfall's flat turf) as their text: two drawn apart are never one object. */
const told = <T>(v: T): T => {
  if (typeof v === 'function') {
    return String(v) as T;
  }
  if (Array.isArray(v)) {
    return v.map(told) as T;
  }
  return v && Object.getPrototypeOf(v) === Object.prototype
    ? (Object.fromEntries(Object.entries(v).map(([k, x]) => [k, told(x)])) as T)
    : v;
};
const tick = () => new Promise(r => setTimeout(r, 5));

describe('a page and the server’s room', () => {
  it.each([...TACTICS_MAPS])('draw exactly the same open %s from the room’s word', async map => {
    const room = roomOf(`map=${map}`);
    const met = await page.meetRoom({ url, connect: wire(room).connect });
    const [ours, theirs] = [met.played.def, room.match.def];
    expect(met.map).toBe(map);
    expect(theirs.open).toBeDefined();
    // Two objects, drawn apart, the same to the last bit; so are the worlds built from them.
    expect(ours).not.toBe(theirs);
    expect(told(ours)).toStrictEqual(told(theirs));
    expect(told(build(ours))).toStrictEqual(told(build(theirs)));
    expect(met.played.site).toStrictEqual(room.match.site);
    expect(room.match.room.world.def).toBe(theirs);
  });

  it('join with the print of the map, and the roster tells its seed to both', async () => {
    const room = roomOf('map=landfall&open=12');
    const [a, b] = [wire(room), wire(room)];
    for (const w of [a, b]) {
      const link = page.socketLink(await page.meetRoom({ url, connect: w.connect }));
      link.socket.onopen = () => link.socket.send(JSON.stringify({ t: 'join', name: 'Ann' }));
      link.open();
      await tick();
      expect(link.seated()).toBe(true);
      expect(link.full()).toBeUndefined();
      expect(link.shop.vehicles).toBeDefined();
    }
    expect([a, b].map(w => rosterOf(w.heard)?.tactics)).toMatchObject([
      { seat: 0, open: 12 },
      { seat: 1, open: 12 },
    ]);
    // One who left and comes back finds the same map.
    a.ws.close();
    const back = await page.meetRoom({ url, connect: wire(room).connect });
    expect(back.open).toBe(12);
    expect(told(back.played.def)).toStrictEqual(told(room.match.def));
  });

  it('draw a new seed for a new match, and no one joins one that is over', async () => {
    const [one, two] = [roomOf('map=highline'), roomOf('map=highline')];
    const seeds = [one, two].map(r => r.match.room.rules.tactics!.open);
    expect(seeds[0]).not.toBe(seeds[1]);
    // The match ends at the room's next tick.
    one.match.room.held = false;
    vi.spyOn(one.match.tactics, 'result').mockReturnValue({
      winner: 0,
      reason: 'points',
      squads: [],
      seconds: 1,
    } as never);
    one.match.room.tick();
    const late = wire(one);
    const link2 = page.socketLink(await page.meetRoom({ url, connect: late.connect }));
    link2.socket.onopen = () => link2.socket.send(JSON.stringify({ t: 'join', name: 'Bob' }));
    link2.open();
    await tick();
    expect(link2.full()).toBe(MATCH_OVER);
    expect(link2.seated()).toBe(false);
  });
});

describe('a page that does not agree with the room never plays', () => {
  const word = (room: TacticsRoom) => ({
    t: 'world',
    map: room.match.map,
    open: room.match.room.rules.tactics!.open,
    print: printOf(room.match.def),
  });

  it.each([
    ['another print', { print: 1 }],
    ['a seed that is no number', { open: '12' }],
    ['a seed out of range', { open: -4 }],
    ['a fraction', { open: 1.5 }],
    ['no seed', { open: undefined }],
    ['an unknown map', { map: 'nowhere' }],
  ])('told %s', async (_, wrong) => {
    const w = wire(undefined, [{ ...word(roomOf('map=highline&open=3')), ...wrong }]);
    await expect(page.meetRoom({ url, connect: w.connect })).rejects.toThrow(OTHER_WORLD);
    expect(w.ws.close).toHaveBeenCalledTimes(1);
  });

  it('without its generators’ chunk', async () => {
    const w = wire(roomOf('map=highline'));
    const generators = () => Promise.reject(new Error('offline'));
    await expect(page.meetRoom({ url, connect: w.connect, generators })).rejects.toThrow(MAP_LOST);
  });

  it('on a server from before the open maps, which says nothing, or one that closes', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const w = wire(undefined);
      const mute = expect(page.meetRoom({ url, connect: w.connect })).rejects.toThrow(OTHER_WORLD);
      await vi.advanceTimersByTimeAsync(10_000);
      await mute;
      const shut = wire(undefined);
      const closed = page.meetRoom({ url, connect: shut.connect });
      shut.ws.onclose!();
      await expect(closed).rejects.toThrow(NO_SERVER);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is refused by the room when its join tells no print, or another: a page from before', () => {
    const room = roomOf('map=highline&open=3');
    for (const world of [undefined, 1]) {
      const w = wire(room);
      const conn: Conn = { send: d => typeof d === 'string' && w.heard.push(JSON.parse(d)) };
      room.match.room.connect(conn);
      room.receive(conn, JSON.stringify({ t: 'join', name: 'Old', world }));
      expect(w.heard).toEqual([{ t: 'full', why: OTHER_WORLD }]);
    }
    expect(room.match.tactics.seats().map(s => s.kind)).toEqual(['ai', 'ai']);
  });

  it('stops when the roster tells another map than the room’s word did', async () => {
    const w = wire(roomOf('map=highline&open=3'));
    const link = page.socketLink(await page.meetRoom({ url, connect: w.connect }));
    link.open();
    w.ws.onmessage!({
      data: JSON.stringify({ t: 'roster', you: 0, players: [], tactics: { seat: 0, open: 4 } }),
    });
    expect(link.full()).toBe(OTHER_WORLD);
    expect(link.seated()).toBe(false);
  });
});
