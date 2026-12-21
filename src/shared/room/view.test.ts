import { describe, expect, it } from 'vitest';
import { SNAP_EVERY } from '../constants/core';
import { decodeSnapshot } from '../protocol/decode';
import { Room } from '../room';
import { KEY } from '../types';
import { ARENA, input, join, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';

/** Four humans, two a team, and who is on which. */
const four = () => {
  const room = new Room({}, ARENA);
  const peers = ['a', 'b', 'c', 'd'].map(n => join(room, n));
  const team = (c: Peer) => room.players().find(p => p.conn === c)!.info.team;
  const idOf = (c: Peer) => room.players().find(p => p.conn === c)!.state.id;
  return { room, peers, team, idOf };
};

/** FNV-1a over every buffer a peer got, in order. */
const hash = (bins: ArrayBuffer[]): number =>
  bins.reduce(
    (h, b) => new Uint8Array(b).reduce((x, y) => Math.imul(x ^ y, 16777619) >>> 0, h),
    2166136261,
  );

describe('Room.view: the snapshot per team under a fog of war', () => {
  it('leaves an enemy the team does not see out of its bytes, and keeps the one it sees', () => {
    const { room, peers, team, idOf } = four();
    const reds = peers.filter(c => team(c) === 0);
    const blues = peers.filter(c => team(c) === 1);
    expect([reds.length, blues.length]).toEqual([2, 2]);
    const [seenBlue, hiddenBlue] = blues.map(idOf);
    room.view = { seen: t => new Set(t === 0 ? [seenBlue] : peers.map(idOf)) };
    peers.forEach(c => (c.bins.length = 0));
    ticks(room, SNAP_EVERY * 6);
    for (const c of reds) {
      expect(c.bins.length).toBe(6);
      for (const b of c.bins) {
        const ids = decodeSnapshot(b)!.players.map(p => p.id);
        expect(ids).not.toContain(hiddenBlue);
        expect(ids).toContain(seenBlue);
        expect(ids).toEqual(expect.arrayContaining(reds.map(idOf)));
      }
    }
    // Blue sees everyone: its snapshot carries all four.
    for (const c of blues) {
      expect(
        decodeSnapshot(c.bins.at(-1)!)!
          .players.map(p => p.id)
          .sort(),
      ).toEqual(peers.map(idOf).sort());
    }
    // Two buffers a snapshot, one per team: teammates share theirs.
    expect(reds[0].bins.at(-1)).toBe(reds[1].bins.at(-1));
    expect(blues[0].bins.at(-1)).toBe(blues[1].bins.at(-1));
    expect(reds[0].bins.at(-1)).not.toBe(blues[0].bins.at(-1));
  });

  it("sends each team its view's frame, after its snapshot, when due", () => {
    const { room, peers, team } = four();
    const asked: [number, number][] = [];
    room.view = {
      seen: () => new Set(),
      frame: (t, tick) => {
        asked.push([t, tick]);
        return tick % (SNAP_EVERY * 2) ? undefined : new Uint8Array([200, t]).buffer;
      },
    };
    peers.forEach(c => (c.bins.length = 0));
    ticks(room, SNAP_EVERY * 4);
    expect(asked.length).toBe(8);
    for (const c of peers) {
      const frames = c.bins.filter(b => new Uint8Array(b)[0] === 200);
      expect(frames.length).toBe(2);
      expect(frames.every(b => new Uint8Array(b)[1] === team(c))).toBe(true);
      expect(decodeSnapshot(c.bins[c.bins.indexOf(frames[0]) - 1])).not.toBeNull();
    }
  });

  it('sends every other mode one buffer, byte-identical to the one before the view', () => {
    const { room, peers } = four();
    for (let k = 0; k < SNAP_EVERY * 20; k++) {
      peers.forEach((c, i) => room.receive(c, input(k, KEY.FORWARD | (k % 7 ? 0 : KEY.JUMP), i)));
      room.tick();
    }
    const last = peers.map(c => c.bins.at(-1));
    expect(last.every(b => b === last[0])).toBe(true);
    // Pinned on the broadcast before Room.view (b832e07a): the same bytes, snapshot for snapshot.
    expect(peers.map(c => hash(c.bins))).toEqual(PINNED);
  });
});

const PINNED = [3535803491, 3535803491, 3535803491, 3535803491];
