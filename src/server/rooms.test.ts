import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebSocket from 'ws';
import { RULES } from '../shared/constants/core';
import { Room } from '../shared/room';
import type { Rules } from '../shared/types';
import { serve } from './index';
import { queryRules } from './query';

describe('per-room rules', () => {
  let http: Server;
  let stop: () => Promise<void>;
  let port: number;
  const sockets: WebSocket[] = [];
  const created: Rules[] = [];

  beforeEach(async () => {
    http = createServer();
    await new Promise<void>(r => http.listen(0, '127.0.0.1', r));
    port = (http.address() as AddressInfo).port;
    created.length = 0;
    // The Room constructor is the one place the rules of a new room show.
    vi.spyOn(Room.prototype, 'start').mockImplementation(function (this: Room) {
      created.push(this.rules);
    });
  });
  afterEach(async () => {
    sockets.splice(0).forEach(ws => ws.terminate());
    await stop();
    await new Promise<void>(r => http.close(() => r()));
    vi.restoreAllMocks();
  });

  /** Opens a socket and waits until the server has seen it (its Room exists). */
  const open = async (path: string): Promise<WebSocket> => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
    sockets.push(ws);
    ws.on('error', () => {});
    await new Promise<void>(r => ws.on('open', () => r()));
    return ws;
  };
  const settle = () => new Promise(r => setTimeout(r, 30));

  it('runs two rooms with different modes on one server (function form)', async () => {
    const calls: [string, string][] = [];
    stop = serve({
      server: http,
      rules: (room, url) => {
        calls.push([room, url.search]);
        return room === 'zombies' ? { mode: 'survival' } : { mode: 'ctf', maxPlayers: 6 };
      },
    });
    await open('/flags');
    await open('/zombies?x=1');
    await open('/zombies');
    await settle();
    expect(calls).toEqual([
      ['flags', ''],
      ['zombies', '?x=1'],
    ]);
    expect(created).toHaveLength(2);
    expect(created[0]).toEqual({ ...RULES, mode: 'ctf', maxPlayers: 6 });
    expect(created[1]?.mode).toBe('survival');
    expect(created[1]?.maxPlayers).toBe(RULES.maxPlayers);
  });

  it('keeps the query out of the room key', async () => {
    stop = serve({ server: http, rules: {} });
    await open('/room?mode=survival');
    await open('/room');
    await settle();
    expect(created).toHaveLength(1);
  });

  it('applies the query to a new room only, never to later joiners', async () => {
    stop = serve({
      server: http,
      rules: (_room, url) => queryRules({ mode: 'ctf' }, url.searchParams),
    });
    await open('/a?mode=survival&map=landfall&bots=3&botSkill=6');
    await open('/a?mode=ctf&map=tranquility&bots=1');
    await settle();
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ mode: 'survival', map: 'landfall', bots: 3, botSkill: 6 });
  });

  it('without a rules function a query changes nothing', async () => {
    stop = serve({ server: http, rules: { mode: 'ctf' } });
    await open('/a?mode=survival&bots=4');
    await settle();
    expect(created[0]).toMatchObject({ mode: 'ctf' });
    expect(created[0]?.bots).toBeUndefined();
  });
});

describe('queryRules', () => {
  const q = (s: string, base: Partial<Rules> = {}) => queryRules(base, new URLSearchParams(s));

  it('plays the insurgent city in deathmatch, survival and capture the flag alone', () => {
    expect(q('map=revolt')).toMatchObject({ map: 'revolt', mode: 'deathmatch' });
    expect(q('map=revolt&mode=survival').mode).toBe('survival');
    expect(q('map=revolt&mode=ctf')).toMatchObject({ map: 'revolt', mode: 'ctf' });
    for (const mode of ['zone', 'escort', 'boss', 'assault', 'assassination']) {
      expect(q(`map=revolt&mode=${mode}`).mode).toBe('deathmatch');
    }
    expect(q('map=revolt&mode=tactics').map).not.toBe('revolt');
  });

  it('plays the landing on Landfall without a mode, a mode asked stays (the user, 2026-12-19)', () => {
    expect(q('map=landfall').mode).toBe('assault');
    expect(q('map=landfall', { map: 'highline' }).mode).toBe('assault');
    expect(q('map=landfall&mode=ctf').mode).toBe('ctf');
    expect(q('map=landfall', { mode: 'survival' }).mode).toBe('survival');
    expect(q('map=highline').mode).toBe('ctf');
    expect(q('map=landfall&bots=2').bots).toBe(2);
    expect(q('bots=2').mode).toBeUndefined();
  });

  it('validates map, mode, bots and botSkill', () => {
    expect(q('map=nowhere').map).toBe('highline');
    expect(q('map=seraphfall').map).toBe('seraphfall');
    expect(q('mode=bogus').mode).toBe('ctf');
    expect(q('mode=survival').mode).toBe('survival');
    expect(q('mode=deathmatch').mode).toBe('deathmatch');
    expect(q('bots=99').bots).toBe(RULES.maxPlayers);
    expect(q('bots=99', { maxPlayers: 4 }).bots).toBe(4);
    expect(q('bots=-2').bots).toBe(0);
    expect(q('bots=abc').bots).toBeUndefined();
    expect(q('botSkill=12').botSkill).toBe(7);
    expect(q('botSkill=-1').botSkill).toBe(0);
    expect(q('botSkill=').botSkill).toBeUndefined();
  });

  it('sets a tactics match from its map, open map and seed', () => {
    expect(q('mode=tactics&map=landfall&open=12&seed=7').tactics).toEqual({
      map: 'landfall',
      open: 12,
      seed: 7,
    });
    expect(q('mode=tactics&map=landfall').mode).toBe('tactics');
    const plain = q('mode=tactics&seed=x').tactics!;
    expect(plain.map).toBe('highline');
    expect(plain.open).toBeUndefined();
    // A seed that is none is dropped: the room draws its own (tactics.ts).
    for (const open of ['x', '-1', '1.5', '4294967296', '1e99', '', 'NaN']) {
      expect(q(`mode=tactics&open=${open}`).tactics!.open, open).toBeUndefined();
    }
    expect(Number.isInteger(plain.seed)).toBe(true);
    expect(q('mode=ctf&seed=7').tactics).toBeUndefined();
  });

  it('keeps the defaults when a key is absent and never sets limits', () => {
    const base: Partial<Rules> = { map: 'landfall', bots: 2, mode: 'survival' };
    expect(q('', base)).toEqual(base);
    expect(q('maxPlayers=99&scoreLimit=1&timeLimit=1&lockMap=1', base)).toEqual(base);
  });
});
