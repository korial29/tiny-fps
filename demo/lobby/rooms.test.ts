import { describe, expect, it } from 'vitest';
import {
  chooseServer,
  createUrl,
  defaultTitle,
  joinUrl,
  normalizeServer,
  parseRooms,
  roomId,
  roomsUrl,
  slug,
} from './rooms';

describe('normalizeServer', () => {
  it('keeps a ws address and drops its path and query', () => {
    expect(normalizeServer('ws://localhost:8787/demo?x=1')).toBe('ws://localhost:8787');
    expect(normalizeServer(' wss://play.example.com/ ')).toBe('wss://play.example.com');
  });
  it('turns http into ws and adds ws:// to a bare host', () => {
    expect(normalizeServer('https://play.example.com')).toBe('wss://play.example.com');
    expect(normalizeServer('http://10.0.0.2:8787')).toBe('ws://10.0.0.2:8787');
    expect(normalizeServer('10.0.0.2:8787')).toBe('ws://10.0.0.2:8787');
  });
  it('refuses what is not an address', () => {
    expect(normalizeServer('')).toBeUndefined();
    expect(normalizeServer('ftp://host')).toBeUndefined();
    expect(normalizeServer('ws://')).toBeUndefined();
  });
});

describe('roomsUrl', () => {
  it('goes from ws to http and from wss to https', () => {
    expect(roomsUrl('ws://localhost:8787')).toBe('http://localhost:8787/rooms');
    expect(roomsUrl('wss://play.example.com')).toBe('https://play.example.com/rooms');
  });
});

describe('room ids', () => {
  it('slugs a title', () => {
    expect(slug("Ann's game!")).toBe('ann-s-game');
    expect(slug('Été à Paris')).toBe('ete-a-paris');
    expect(slug('A very long title that goes on')).toBe('a-very-long-titl');
    expect(slug('Mid-dash cut here, ok')).toBe('mid-dash-cut-her');
    expect(slug('   ')).toBe('game');
    expect(slug('日本')).toBe('game');
  });
  it('adds four random characters', () => {
    expect(roomId('My game', () => 0)).toBe('my-game-0000');
    expect(roomId('My game', () => 0.999999)).toMatch(/^my-game-[0-9a-z]{4}$/);
    expect(roomId('x')).toMatch(/^x-[0-9a-z]{4}$/);
  });
});

describe('urls', () => {
  it('creates a room with the rules in the query', () => {
    const url = new URL(
      createUrl('ws://h:8787', 'ann-s-game-k3f9', {
        title: "Ann's game & co",
        map: 'landfall',
        mode: 'survival',
        bots: 4,
        botSkill: 5,
      }),
    );
    expect(url.pathname).toBe('/ann-s-game-k3f9');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      title: "Ann's game & co",
      map: 'landfall',
      mode: 'survival',
      bots: '4',
      botSkill: '5',
    });
  });
  it('joins a room by its id alone', () => {
    expect(joinUrl('wss://h', 'a b/c')).toBe('wss://h/a%20b%2Fc');
  });
  it('names a game after the player', () => {
    expect(defaultTitle(' Ann ')).toBe("Ann's game");
    expect(defaultTitle('')).toBe("Player's game");
  });
});

describe('parseRooms', () => {
  it('keeps the well-formed rooms', () => {
    const good = { id: 'a', title: 'A', map: 'highline', mode: 'ctf', players: 1, max: 8, bots: 2 };
    expect(parseRooms([good, { id: 'b' }, null, 3, { ...good, players: 'x' }])).toEqual([good]);
    expect(parseRooms([{ ...good, bots: undefined }])[0].bots).toBe(0);
  });
  it('gives nothing for a non-list', () => {
    expect(parseRooms({ error: 1 })).toEqual([]);
    expect(parseRooms(null)).toEqual([]);
  });
});

describe('chooseServer', () => {
  const location = { protocol: 'http:', hostname: 'example.org' };
  it('goes param, saved, built, then the page host on 8787', () => {
    const all = { param: 'ws://p:1', saved: 'ws://s:2', built: 'wss://b', location };
    expect(chooseServer(all)).toBe('ws://p:1');
    expect(chooseServer({ ...all, param: null })).toBe('ws://s:2');
    expect(chooseServer({ ...all, param: '', saved: ' ' })).toBe('wss://b');
    expect(chooseServer({ location })).toBe('ws://example.org:8787');
  });
  it('skips what is not an address and follows https and files', () => {
    expect(chooseServer({ param: 'ftp://x', built: '', location })).toBe('ws://example.org:8787');
    expect(chooseServer({ location: { protocol: 'https:', hostname: 'a.io' } })).toBe(
      'wss://a.io:8787',
    );
    expect(chooseServer({ location: { protocol: 'file:', hostname: '' } })).toBe(
      'ws://localhost:8787',
    );
  });
});
