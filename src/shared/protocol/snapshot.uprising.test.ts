// The uprising on the wire (protocol/uprising.ts): its bytes come last, in its rooms alone.
import { describe, expect, it } from 'vitest';
import { revolt } from '../../../test/revolt';
import { snap, ticks } from '../../../test/room';
import { player } from '../../../test/snapshot';
import { IDLE } from '../../../test/teams';
import type { Snapshot } from '../types';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';

const state = {
  lives: 2,
  weak: [
    { blows: 3, open: true },
    { blows: 1, open: false },
    { blows: 0, open: false },
    { blows: 0, open: true },
  ],
};
const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 7,
  players: [player(0)],
  ...IDLE,
  ...over,
});
const PARTS: Partial<Snapshot>[] = [
  {},
  { balls: [{ id: 3, by: 1, x: 1, y: 2, z: 3, dx: 0, dy: 0, dz: -1, burst: false, power: 1 }] },
  { doors: [0, 1, 1] },
  // The station's low byte is the uprising's mark.
  { station: { phase: 2, team: 1, left: 31, used: 1 } },
  { doors: [1], station: { phase: 2, team: 1, left: 31, used: 1 } },
];

describe('snapshot: the uprising', () => {
  it('round-trips its lives, relays and gate, with and without the parts before them', () => {
    for (const part of PARTS) {
      const buf = encodeSnapshot(frame({ ...part, revolt: state }));
      const s = decodeSnapshot(buf)!;
      const bare = decodeSnapshot(encodeSnapshot(frame(part)))!;
      expect(s.revolt).toEqual(state);
      expect([bare.revolt, s.sneak, s.caves]).toEqual([undefined, undefined, undefined]);
      expect([s.balls, s.doors, s.station]).toEqual([bare.balls, bare.doors, bare.station]);
      expect(decodeSnapshot(buf.slice(0, -1))).toBeNull();
    }
  });

  it('is in the frames of its room', () => {
    const { room, conn } = revolt();
    ticks(room, 2);
    expect(snap(conn).revolt).toEqual({
      lives: 3,
      weak: Array.from({ length: 4 }, () => ({ blows: 0, open: false })),
    });
  });
});
