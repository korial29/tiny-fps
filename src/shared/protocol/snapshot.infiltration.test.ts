// The infiltration on the wire (protocol/infiltration.ts): its bytes come last, in its rooms alone.
import { describe, expect, it } from 'vitest';
import { infiltrate } from '../../../test/fort';
import { snap, ticks } from '../../../test/room';
import { player } from '../../../test/snapshot';
import { IDLE } from '../../../test/teams';
import { ALERT } from '../infiltration/types';
import type { Snapshot } from '../types';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { SNAP_SNEAK } from './infiltration';

const sneak = { alert: ALERT.ALARM, lives: 2, seen: true, doubt: 0.6, by: 11, aware: 0x8421 };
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
  { station: { phase: 1, team: 0, left: 20, used: 1 } },
  { doors: [1], station: { phase: 1, team: 0, left: 20, used: 1 } },
];

describe('snapshot: the infiltration', () => {
  it('round-trips each field, with and without balls, doors and the station', () => {
    for (const part of PARTS) {
      const s = decodeSnapshot(encodeSnapshot(frame({ ...part, sneak })))!;
      expect(s.sneak).toEqual({ ...sneak, doubt: expect.closeTo(0.6, 2) });
      const bare = decodeSnapshot(encodeSnapshot(frame(part)))!;
      expect(bare.sneak).toBeUndefined();
      expect([s.balls, s.doors, s.station]).toEqual([bare.balls, bare.doors, bare.station]);
    }
  });

  it('carries each searchlight, with and without the parts before them', () => {
    const lamps = [
      { x: 12.34, y: 1, z: -40.05, lit: true },
      { x: -3, y: 0.42, z: 7.5, lit: false },
      { x: 0, y: 0, z: 0, lit: true },
    ];
    for (const part of PARTS) {
      const buf = encodeSnapshot(frame({ ...part, sneak: { ...sneak, lamps } }));
      const s = decodeSnapshot(buf)!;
      expect(s.sneak!.lamps).toEqual(lamps);
      const bare = decodeSnapshot(encodeSnapshot(frame(part)))!;
      expect([s.balls, s.doors, s.station]).toEqual([bare.balls, bare.doors, bare.station]);
      expect(decodeSnapshot(buf.slice(0, -1))).toBeNull();
    }
  });

  it('carries each weak spot, with and without searchlights and the parts before them', () => {
    const weak = [
      { blows: 2, open: false },
      { blows: 0, open: true },
      { blows: 3, open: true },
    ];
    // Eight of each, the most, and a count that a lamp's bytes could pass for.
    const eight = Array.from({ length: 8 }, (_, k) => ({ blows: k % 3, open: k % 2 > 0 }));
    const lamp = { x: 1, y: 2, z: 3, lit: true };
    for (const part of PARTS) {
      for (const all of [weak, eight]) {
        for (const lamps of [undefined, [lamp], Array.from({ length: 8 }, () => lamp)]) {
          const more = { ...(lamps && { lamps }), weak: all };
          const buf = encodeSnapshot(frame({ ...part, sneak: { ...sneak, ...more } }));
          const s = decodeSnapshot(buf)!;
          const bare = decodeSnapshot(encodeSnapshot(frame(part)))!;
          expect(s.sneak).toMatchObject(more);
          expect([s.balls, s.doors, s.station]).toEqual([bare.balls, bare.doors, bare.station]);
        }
      }
    }
  });

  it('carries nobody in doubt, and refuses bytes that are none', () => {
    const none = { alert: ALERT.CALM, lives: 3, seen: false, doubt: 0, by: -1, aware: 0 };
    const buf = encodeSnapshot(frame({ sneak: none }));
    expect(decodeSnapshot(buf)!.sneak).toEqual(none);
    new DataView(buf).setUint8(buf.byteLength - SNAP_SNEAK, 0);
    expect(decodeSnapshot(buf)).toBeNull();
  });

  it('is in the frames of its room', () => {
    const { room, conn } = infiltrate();
    ticks(room, 2);
    expect(snap(conn).sneak).toMatchObject({ alert: ALERT.CALM, lives: 3, seen: false });
  });

  it('carries the escape in one byte more, in its frames alone', () => {
    const lamps = [{ x: 1, y: 2, z: 3, lit: true }];
    const weak = [{ blows: 1, open: false }];
    const plain = encodeSnapshot(frame({ sneak: { ...sneak, lamps, weak } }));
    for (const part of PARTS) {
      for (const step of [0, 1, 2, 3, 4, 5] as const) {
        for (const found of [0, 1, 3]) {
          for (const more of [{}, { lamps }, { lamps, weak }]) {
            const s = { ...sneak, ...more, escape: { step, found } };
            const got = decodeSnapshot(encodeSnapshot(frame({ ...part, sneak: s })))!.sneak!;
            expect(got).toEqual({ ...s, doubt: expect.closeTo(0.6, 2) });
          }
        }
      }
    }
    const on = encodeSnapshot(
      frame({ sneak: { ...sneak, lamps, weak, escape: { step: 5, found: 3 } } }),
    );
    expect(new Uint8Array(on).slice(0, -1)).toEqual(new Uint8Array(plain));
    expect(on.byteLength).toBe(plain.byteLength + 1);
    // A step that does not exist is no frame.
    new Uint8Array(on)[on.byteLength - 1] = 0xe0 | (6 << 2);
    expect(decodeSnapshot(on)).toBeNull();
  });
});
