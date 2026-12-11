import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebSocket from 'ws';
import { RULES } from '../shared/constants/core';
import { decodeSnapshot } from '../shared/protocol/decode';
import { encodeInput } from '../shared/protocol/input';
import type { ServerText } from '../shared/protocol/text';
import { Room } from '../shared/room';
import type { Rules } from '../shared/types';
import { KEY } from '../shared/types';
import { serve } from './index';

const until = async (check: () => boolean, ms = 2000): Promise<void> => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) {
      throw new Error('timed out');
    }
    await new Promise(r => setTimeout(r, 5));
  }
};

describe('serve', () => {
  let http: Server;
  let stop: () => Promise<void>;
  let port: number;
  const sockets: WebSocket[] = [];

  const client = (path: string, name: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    sockets.push(ws);
    ws.binaryType = 'arraybuffer';
    const texts: ServerText[] = [];
    const binaries: ArrayBuffer[] = [];
    let closed = false;
    ws.on('message', (data, isBinary) =>
      isBinary ? binaries.push(data as ArrayBuffer) : texts.push(JSON.parse(String(data))),
    );
    ws.on('open', () => ws.send(JSON.stringify({ t: 'join', name })));
    ws.on('error', () => {});
    ws.on('close', () => (closed = true));
    const roster = () => {
      const r = texts.filter(m => m.t === 'roster').pop();
      return r?.t === 'roster' ? r : undefined;
    };
    const names = () => roster()?.players.map(p => p.name) ?? [];
    return { ws, texts, binaries, roster, names, closed: () => closed };
  };

  beforeEach(async () => {
    http = createServer();
    await new Promise<void>(r => http.listen(0, '127.0.0.1', r));
    port = (http.address() as AddressInfo).port;
    stop = serve({ server: http });
  });

  afterEach(async () => {
    sockets.splice(0).forEach(ws => ws.terminate());
    await stop();
    await new Promise(r => http.close(r));
    vi.restoreAllMocks();
  });

  it('joins two clients in one room: roster, snapshots, inputs', async () => {
    const a = client('/demo', 'Ann');
    const b = client('/demo', 'Bob');
    await until(() => a.names().length === 2 && b.names().length === 2);
    expect(a.names().sort()).toEqual(['Ann', 'Bob']);
    const { you } = a.roster()!;
    expect(b.roster()!.you).not.toBe(you);

    await until(() => a.binaries.length > 0 && b.binaries.length > 0);
    expect(decodeSnapshot(a.binaries.at(-1)!)?.players).toHaveLength(2);

    // A binary input travels through the Buffer → ArrayBuffer copy, moves the player and is
    // acked. The snapshot comes from the real timer, hence the loose bounds.
    const z0 = decodeSnapshot(a.binaries.at(-1)!)!.players.find(p => p.id === you)!.z;
    for (let seq = 0; seq < 5; seq++) {
      a.ws.send(encodeInput({ seq, keys: KEY.FORWARD, yaw: 0, pitch: 0 }));
    }
    await until(() => {
      const p = decodeSnapshot(a.binaries.at(-1)!)?.players.find(q => q.id === you);
      return p?.ack === 4;
    });
    const p = decodeSnapshot(a.binaries.at(-1)!)!.players.find(q => q.id === you)!;
    // Five steps from a stand: 50 m/s² for 5 / 60 s, about 0.21 m.
    expect(p.z).toBeCloseTo(z0 - 0.21, 1);
  });

  it('closes a connection that sends an oversized frame', async () => {
    const a = client('/demo', 'a');
    await until(() => a.roster() !== undefined);
    a.ws.send(new Uint8Array(1024));
    await until(a.closed);
  });

  it('uses one room per path', async () => {
    const a = client('/demo', 'a');
    const b = client('/other', 'b');
    const c = client('/', 'c');
    const d = client('/demo?x=1', 'd');
    await until(() => [a, b, c, d].every(x => x.roster()) && a.names().length === 2);
    expect(a.names().sort()).toEqual(['a', 'd']);
    expect(b.names()).toEqual(['b']);
    expect(c.names()).toEqual(['c']);
    expect(d.names().sort()).toEqual(['a', 'd']);
  });

  it('stops and drops a room when its last client leaves', async () => {
    const roomStop = vi.spyOn(Room.prototype, 'stop');
    const a = client('/demo', 'a');
    const b = client('/demo', 'b');
    await until(() => a.names().length === 2);
    b.ws.close();
    await until(() => a.names().length === 1);
    expect(roomStop).not.toHaveBeenCalled();
    a.ws.close();
    await until(() => roomStop.mock.calls.length === 1);

    // A newcomer gets a fresh room.
    const c = client('/demo', 'c');
    await until(() => c.names().length === 1);
    expect(c.names()).toEqual(['c']);
  });

  it('stop() closes the sockets and the ws server, not a server it did not create', async () => {
    const a = client('/demo', 'a');
    await until(() => a.roster() !== undefined);
    const roomStop = vi.spyOn(Room.prototype, 'stop');
    await stop();
    await until(a.closed);
    expect(roomStop).toHaveBeenCalled();
    expect(http.listening).toBe(true);

    // Upgrades are no longer handled, and a second stop is harmless.
    expect(http.listenerCount('upgrade')).toBe(0);
    await expect(stop()).resolves.toBeUndefined();
  });

  it('gives the rules to every room', async () => {
    await stop();
    stop = serve({ server: http, rules: { maxPlayers: 1 } });
    const connect = vi.spyOn(Room.prototype, 'connect');
    const a = client('/a', 'a');
    const b = client('/b', 'b');
    await until(() => !!a.roster() && !!b.roster());
    const rules = connect.mock.contexts.map(r => (r as unknown as { rules: Rules }).rules);
    expect(rules).toEqual([
      { ...RULES, maxPlayers: 1 },
      { ...RULES, maxPlayers: 1 },
    ]);
    // The second player of a room is told it is full.
    const c = client('/a', 'c');
    await until(() => c.texts.length > 0);
    expect(c.texts).toEqual([{ t: 'full' }]);
  });

  it('closes the HTTP server it created', async () => {
    const own = serve({ port: 0 });
    await expect(own()).resolves.toBeUndefined();
  });
});

describe('GET /rooms', () => {
  let stop: () => Promise<void>;
  let port: number;
  const sockets: WebSocket[] = [];

  const join = async (path: string, name: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    sockets.push(ws);
    ws.on('error', () => {});
    let joined = false;
    ws.on('message', () => (joined = true));
    ws.on('open', () => ws.send(JSON.stringify({ t: 'join', name })));
    await until(() => joined);
    return ws;
  };
  const list = async () => {
    const res = await fetch(`http://127.0.0.1:${port}/rooms`);
    return { res, rooms: (await res.json()) as unknown[] };
  };

  beforeEach(async () => {
    // Ask the system for a free port, then give it to serve().
    const probe = createServer();
    await new Promise<void>(r => probe.listen(0, '127.0.0.1', r));
    port = (probe.address() as AddressInfo).port;
    await new Promise(r => probe.close(r));
    stop = serve({
      port,
      rules: (_room, url) => ({
        mode: url.searchParams.get('mode') === 'survival' ? 'survival' : 'ctf',
        bots: 2,
      }),
    });
    await new Promise(r => setTimeout(r, 20));
  });

  afterEach(async () => {
    sockets.splice(0).forEach(ws => ws.terminate());
    await stop();
  });

  it("reports each room's tick timing and the process load on /stats", async () => {
    await join('/arena', 'Ann');
    await until(() => true);
    await new Promise(r => setTimeout(r, 150));
    const res = await fetch(`http://127.0.0.1:${port}/stats`);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const body = (await res.json()) as {
      process: Record<string, number>;
      rooms: Record<string, number | string>[];
    };
    expect(Object.keys(body.process).sort()).toEqual(
      ['cpu', 'loopMax', 'loopP50', 'loopP99', 'rss', 'uptime'].sort(),
    );
    expect(body.rooms).toHaveLength(1);
    const [r] = body.rooms;
    expect(r.id).toBe('arena');
    expect(r.humans).toBe(1);
    expect(r.bots).toBe(1);
    expect(r.ticks as number).toBeGreaterThan(0);
    expect(r.snapBytes as number).toBeGreaterThan(0);
    for (const k of [
      'tickP50',
      'tickP99',
      'tickMax',
      'lateP99',
      'lateMax',
      'catchUps',
      'dropped',
    ]) {
      expect(typeof r[k]).toBe('number');
    }
  });

  it('lists rooms with people, titled by the creator, open to any origin', async () => {
    expect((await list()).rooms).toEqual([]);
    await join('/arena?title=%20Ann%27s%20game%07%20&mode=survival', 'Ann');
    await join('/arena?title=ignored', 'Bob');
    await join('/plain', 'Cy');
    const { res, rooms } = await list();
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(rooms).toEqual([
      {
        id: 'arena',
        title: "Ann's game",
        map: 'highline',
        mode: 'survival',
        players: 2,
        max: RULES.maxPlayers,
        bots: 2,
      },
      {
        id: 'plain',
        title: 'plain',
        map: 'highline',
        mode: 'ctf',
        players: 1,
        max: RULES.maxPlayers,
        bots: 2,
      },
    ]);
  });

  it('cuts a title to 32 characters and hides a room once it empties', async () => {
    const a = await join(`/long?title=${'x'.repeat(50)}`, 'a');
    expect(((await list()).rooms[0] as { title: string }).title).toBe('x'.repeat(32));
    a.close();
    const end = Date.now() + 2000;
    while ((await list()).rooms.length && Date.now() < end) {
      await new Promise(r => setTimeout(r, 10));
    }
    expect((await list()).rooms).toEqual([]);
  });

  it('answers the preflight and 404s the rest', async () => {
    const pre = await fetch(`http://127.0.0.1:${port}/rooms`, { method: 'OPTIONS' });
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-origin')).toBe('*');
    expect((await fetch(`http://127.0.0.1:${port}/other`)).status).toBe(404);
  });
});
