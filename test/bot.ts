// Test helpers: a recording peer and the room drivers shared by the pieces of the bot tests.
import { decodeSnapshot } from '../src/shared/protocol/decode';
import type { ServerText } from '../src/shared/protocol/text';
import type { Room } from '../src/shared/room';
import type { Conn, Snapshot } from '../src/shared/types';

/** A peer that records what the room sends it. */
export const peer = () => {
  const texts: ServerText[] = [];
  const bins: ArrayBuffer[] = [];
  const conn: Conn & { texts: ServerText[]; bins: ArrayBuffer[] } = {
    texts,
    bins,
    send: data => (typeof data === 'string' ? texts.push(JSON.parse(data)) : bins.push(data)),
  };
  return conn;
};
export type Peer = ReturnType<typeof peer>;

export const roster = (c: Peer) => {
  const r = c.texts.filter(m => m.t === 'roster').pop();
  if (r?.t !== 'roster') {
    throw new Error('no roster');
  }
  return r;
};
export const snap = (c: Peer): Snapshot => decodeSnapshot(c.bins.at(-1)!)!;

export const join = (room: Room, name = 'a'): Peer => {
  const c = peer();
  room.connect(c);
  room.receive(c, JSON.stringify({ t: 'join', name }));
  return c;
};

export const ticks = (room: Room, n: number): void => {
  for (let k = 0; k < n; k++) {
    room.tick();
  }
};

/** Red's and blue's players in a roster: how many of each, bots or not. */
export const sides = (c: Peer) => {
  const { players } = roster(c);
  return [0, 1].map(t => players.filter(p => p.team === t).length);
};
