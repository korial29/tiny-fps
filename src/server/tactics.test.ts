import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { MAPS } from '../shared/maps';
import { printOf } from '../shared/tactics/open';
import { decodeSnapshot } from '../shared/protocol/decode';
import type { ServerText } from '../shared/protocol/text';
import { DEFAULT_FORCE } from '../shared/tactics/data';
import type { Match } from '../shared/tactics/match';
import { SEATS_TAKEN } from '../shared/tactics/seating';
import type { Conn } from '../shared/types';
import { serve } from './index';
import { COMMANDERS, roomList } from './list';
import { queryRules } from './query';
import { tacticsRoom } from './tactics';

const until = async (check: () => boolean, ms = 4000): Promise<void> => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) {
      throw new Error('timed out');
    }
    await new Promise(r => setTimeout(r, 5));
  }
};

describe('a tactics room on the server (multiplayer lot 6)', () => {
  let http: Server;
  let stop: () => Promise<void>;
  let port: number;
  const sockets: WebSocket[] = [];
  const matches = new Map<string, Match>();

  const client = (path: string, name: string) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    sockets.push(ws);
    ws.binaryType = 'arraybuffer';
    const texts: ServerText[] = [];
    const binaries: ArrayBuffer[] = [];
    ws.on('message', (data, isBinary) =>
      isBinary ? binaries.push(data as ArrayBuffer) : texts.push(JSON.parse(String(data))),
    );
    // The page's way in (demo/rts/link/meet.ts): it joins with the print of the map it was told.
    ws.on('message', (data, isBinary) => {
      const m = isBinary ? undefined : (JSON.parse(String(data)) as ServerText);
      if (m?.t === 'world') {
        ws.send(JSON.stringify({ t: 'join', name, world: m.print }));
      }
    });
    ws.on('error', () => {});
    const roster = () => {
      const r = texts.filter(m => m.t === 'roster').pop();
      return r?.t === 'roster' ? r : undefined;
    };
    const send = (m: unknown) => ws.send(JSON.stringify(m));
    return { ws, texts, binaries, roster, send };
  };

  beforeEach(async () => {
    http = createServer();
    await new Promise<void>(r => http.listen(0, '127.0.0.1', r));
    port = (http.address() as AddressInfo).port;
    stop = serve({
      server: http,
      rules: (_room, url) => queryRules({}, url.searchParams),
      tacticsWait: 0.4,
      onTactics: (name, m) => matches.set(name, m),
    });
  });

  afterEach(async () => {
    sockets.splice(0).forEach(ws => ws.terminate());
    await stop();
    await new Promise(r => http.close(r));
    matches.clear();
  });

  const PATH = '/war?mode=tactics&seed=5';

  it('seats two commanders, starts on both readies, keeps orders and fog to each side', async () => {
    const a = client(PATH, 'Ann');
    await until(() => a.roster()?.tactics?.seat === 0);
    const b = client(PATH, 'Bob');
    await until(() => b.roster()?.tactics?.seat === 1);
    const m = matches.get('war')!;
    const { room, tactics: t } = m;
    expect(t.seats().map(s => s.kind)).toEqual(['human', 'human']);

    // A third person: refused, with the reason.
    const c = client(PATH, 'Cid');
    await until(() => c.texts.some(x => x.t === 'full'));
    expect(c.texts).toContainEqual({ t: 'full', why: SEATS_TAKEN });

    a.send({ t: 'ready', force: [...DEFAULT_FORCE] });
    await new Promise(r => setTimeout(r, 50));
    expect(room.held).toBe(true);
    b.send({ t: 'ready', force: [...DEFAULT_FORCE] });
    await until(() => !room.held);

    // A's order moves his squad, never Bob's.
    const squad = (team: number) => t.squads().find(s => s.team === team && s.n === 0)!;
    const blue = JSON.stringify(squad(1).command);
    a.send({ t: 'order', squads: [0], kind: 'move', to: [1, 2, 3] });
    await until(() => squad(0).command.kind === 'move');
    expect(squad(0).command).toMatchObject({ kind: 'move', at: [1, 2, 3] });
    expect(JSON.stringify(squad(1).command)).toBe(blue);

    // A's snapshots carry no blue fighter out of red's sight.
    const teamOf = new Map(room.players().map(p => [p.info.id, p.info.team]));
    const seen = new Set<number>();
    const from = a.binaries.length;
    const sample = setInterval(() => room.view!.seen(0).forEach(id => seen.add(id)), 2);
    await new Promise(r => setTimeout(r, 600));
    clearInterval(sample);
    room.view!.seen(0).forEach(id => seen.add(id));
    const got = a.binaries
      .slice(from)
      .flatMap(buf => decodeSnapshot(buf)?.players ?? [])
      .filter(p => teamOf.get(p.id) === 1);
    const blues = [...teamOf.values()].filter(team => team === 1).length;
    expect(got.length).toBeGreaterThan(0);
    expect(got.every(p => seen.has(p.id))).toBe(true);
    expect([...seen].filter(id => teamOf.get(id) === 1).length).toBeLessThan(blues);

    // Bob leaves: the AI commands blue, his body plays on as a bot, the match goes on.
    const bob = b.roster()!.you;
    b.ws.close();
    await until(() => t.seats()[1].kind === 'ai');
    expect(room.players().find(p => p.info.id === bob)?.bot).toBeDefined();
    const at = room.ticks;
    await until(() => room.ticks > at + 5);
    expect(room.held).toBe(false);
  });

  it('plays an empty seat with the AI commander, and starts at the wait without a ready', async () => {
    const a = client(PATH, 'Ann');
    await until(() => a.roster()?.tactics?.seat === 0);
    const { room, tactics: t } = matches.get('war')!;
    expect(t.seats()[1].kind).toBe('ai');
    await until(() => !room.held);
    expect(t.forces()[0]).toEqual(DEFAULT_FORCE);
    // The AI commander gives blue's squads their orders.
    await until(
      () =>
        t
          .squads()
          .filter(s => s.team === 1)
          .some(s => s.command.kind === 'move'),
      30000,
    );
  }, 40000);
});

describe('the list of a server’s games', () => {
  it('says a tactics room is full with its two commanders (lot 7, the Join button’s Full)', () => {
    const r = tacticsRoom({ map: 'highline', seed: 1 });
    try {
      const entry = { room: r.match.room, tactics: r, conns: 2, title: 'War' };
      for (const name of ['Ann', 'Bob']) {
        const conn: Conn = { send: () => {} };
        r.match.room.connect(conn);
        r.receive(conn, JSON.stringify({ t: 'join', name, world: printOf(r.match.def) }));
      }
      expect(roomList(new Map([['war', entry]]))).toMatchObject([
        { id: 'war', title: 'War', mode: 'tactics', players: 2, max: COMMANDERS },
      ]);
      expect(COMMANDERS).toBe(2);
    } finally {
      r.stop();
    }
  });
});

describe('tacticsRoom', () => {
  it.each(Object.keys(MAPS))('builds an open %s, of the seed asked or one of its own', map => {
    for (const open of [undefined, 4]) {
      const r = tacticsRoom({ map, seed: 1, ...(open === undefined ? {} : { open }) });
      try {
        expect(r.match.map).toBe(map);
        expect(r.match.def.open).toBeDefined();
        const drawn = r.match.room.rules.tactics!.open;
        expect(drawn).toEqual(open ?? expect.any(Number));
        const texts: ServerText[] = [];
        const conn: Conn = { send: d => typeof d === 'string' && texts.push(JSON.parse(d)) };
        r.match.room.connect(conn);
        r.greet(conn);
        const world = printOf(r.match.def);
        expect(texts).toEqual([{ t: 'world', map, open: drawn, print: world }]);
        r.receive(conn, JSON.stringify({ t: 'join', name: 'Ann', world }));
        expect(texts.filter(x => x.t === 'roster').pop()).toMatchObject({
          map,
          tactics: { seat: 0, open: drawn },
        });
        // The host's pick of a next map is ignored: it would change the world under the squads.
        r.receive(
          conn,
          JSON.stringify({ t: 'map', map: map === 'landfall' ? 'highline' : 'landfall' }),
        );
        expect(r.match.room.next).toBeUndefined();
        r.leave(conn);
      } finally {
        r.stop();
      }
    }
  });
});
