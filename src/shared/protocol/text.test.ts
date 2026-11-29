import { describe, expect, it } from 'vitest';
import { parseText } from '../protocol';
import type { ServerText } from '../protocol';

describe('the end of a match', () => {
  it('is a text message with the score and what each player did', () => {
    const end: ServerText = {
      t: 'end',
      score: [3, 1],
      players: [{ id: 2, name: 'Ann', team: 0, caps: 3, returns: 1, frags: 2 }],
    };
    expect(parseText<ServerText>(JSON.stringify(end))).toEqual(end);
  });
});

describe('the roster', () => {
  it('carries the key of the map, and parses without one', () => {
    const roster: ServerText = { t: 'roster', you: 0, players: [], map: 'tranquility' };
    expect(parseText<ServerText>(JSON.stringify(roster))).toEqual(roster);
    expect(parseText<ServerText>('{"t":"roster","you":0,"players":[]}')).toMatchObject({
      t: 'roster',
    });
  });
});

describe('parseText', () => {
  it('parses a typed message and rejects the rest', () => {
    expect(parseText('{"t":"join","name":"a"}')).toEqual({ t: 'join', name: 'a' });
    expect(parseText('nope')).toBeNull();
    expect(parseText('null')).toBeNull();
    expect(parseText('{"t":1}')).toBeNull();
  });
});
