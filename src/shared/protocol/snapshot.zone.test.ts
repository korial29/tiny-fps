// King of the hill on the wire (protocol/zone.ts): the holder in a byte of its own after the flags,
// each team's whole seconds held in the score bytes. A capture the flag frame keeps master's bytes
// (as of 94c9f428) but for that byte, 0, and the Dictator's after it (protocol/boss.ts).
import { describe, expect, it } from 'vitest';
import { FLAG } from '../types';
import type { Snapshot } from '../types';
import { HOLD } from '../zone/data';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { SNAP_ZONE } from './zone';
import { SNAP_BOSS } from './boss';
import { SNAP_ASSAULT } from './assault';

const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 7,
  players: [player(0)],
  ...IDLE,
  ...over,
});

/** A capture the flag frame with every optional part: a carried and a dropped flag, a ball, doors, the station. */
const busy = frame({
  tick: 9,
  players: [player(0), player(2, { by: 1 })],
  score: [2, 1],
  clock: 133,
  packs: 5,
  flags: [
    { state: FLAG.CARRIED, by: 2, x: 0, y: 0, z: 0, left: 0 },
    { state: FLAG.DROPPED, by: 0, x: 1.5, y: 2.25, z: -3, left: 7 },
  ],
  balls: [{ id: 3, by: 1, x: 1, y: 2, z: 3, dx: 0, dy: 0, dz: -1, burst: false, power: 1 }],
  doors: [0, 0.5, 1],
  station: { phase: 1, team: 0, left: 20, used: 1 },
});

/**
 * Master's bytes past the players (94c9f428's encodeSnapshot), and where the flags end in them: the
 * match, the flags, then the balls, the doors and the station.
 */
const MASTER = {
  idle: { players: 1, flagsEnd: 12, tail: [0, 0, 1, 224, 0, 0, 0, 0, 0, 0, 0, 0] },
  busy: {
    players: 2,
    flagsEnd: 20,
    tail: [
      ...[2, 1, 0, 133, 0, 0, 0, 0, 0, 5],
      ...[1, 2, 2, 0, 24, 0, 36, 255, 208, 7],
      ...[1, 3, 1, 0, 32, 0, 64, 0, 96, 0, 0, 1],
      ...[3, 8, 240, 64, 161],
    ],
  },
};

describe('snapshot: king of the hill', () => {
  it('round-trips each holder and the seconds held', () => {
    for (const zone of Object.values(HOLD)) {
      const back = decodeSnapshot(encodeSnapshot(frame({ zone, score: [87, 142], clock: 211 })))!;
      expect(back.zone).toBe(zone);
      expect(back.score).toEqual([87, 142]);
      expect(back.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
    }
    expect(decodeSnapshot(encodeSnapshot({ ...busy, zone: HOLD.BLUE }))).toEqual({
      ...decodeSnapshot(encodeSnapshot(busy)),
      zone: HOLD.BLUE,
    });
  });

  it('keeps a capture the flag frame byte for byte as master wrote it, but the zone’s, the Dictator’s and the landing’s 0 after the flags', () => {
    for (const [s, m] of [
      [frame(), MASTER.idle],
      [busy, MASTER.busy],
    ] as const) {
      const all = bytes(encodeSnapshot(s));
      const head = SNAP_HEAD + m.players * SNAP_PLAYER;
      const tail = all.slice(head);
      expect(tail.slice(m.flagsEnd, m.flagsEnd + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT)).toEqual([
        0, 0, 0,
      ]);
      expect([
        ...tail.slice(0, m.flagsEnd),
        ...tail.slice(m.flagsEnd + SNAP_ZONE + SNAP_BOSS + SNAP_ASSAULT),
      ]).toEqual(m.tail);
      expect(decodeSnapshot(encodeSnapshot(s))!).not.toHaveProperty('zone');
    }
  });

  it('writes the holder plus one in its byte after the flags', () => {
    const at = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2;
    expect(bytes(encodeSnapshot(frame({ zone: HOLD.CONTESTED })))[at]).toBe(HOLD.CONTESTED + 1);
    expect(
      bytes(encodeSnapshot(frame({ zone: HOLD.CONTESTED })))[SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH],
    ).toBe(FLAG.HOME);
  });

  it('caps the seconds at a byte', () => {
    const back = decodeSnapshot(encodeSnapshot(frame({ zone: HOLD.RED, score: [300, 0] })))!;
    expect(back.score).toEqual([255, 0]);
  });

  it('refuses a holder past HOLD.EMPTY, and a frame cut before the zone’s byte', () => {
    const buf = new Uint8Array(encodeSnapshot(frame()));
    const at = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2;
    buf[at] = HOLD.EMPTY + 2;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
    expect(decodeSnapshot(buf.slice(0, at).buffer)).toBeNull();
  });
});
