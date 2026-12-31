// The caves' section of a snapshot (caves.ts): read back whatever else the frame carries, and no byte of
// any other game's frame.
import { describe, expect, it } from 'vitest';
import type { CavesWire } from '../caves/state';
import { SPECIAL } from '../caves/chief/data';
import { crescentAt, ringAt } from '../caves/chief/state';
import type { Duel } from '../caves/chief/state';
import { FLAG, NOBODY } from '../types';
import type { Snapshot } from '../types';
import { SNAP_CAVES } from './caves';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';

const home = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 9,
  players: [],
  score: [0, 0],
  clock: 300,
  over: false,
  flags: [home, home],
  packs: 0,
  ...over,
});
const caves: CavesWire = {
  part: 5,
  found: 7,
  taken: 0x80000001,
  gone: [0, 1319, 0, 2100, 0, 7],
  done: 0xffffffff,
  eggs: [7, 0, 3, 6, 1, 7],
  called: true,
  came: 599,
  fell: true,
  offered: true,
  scene: 2,
  t: 479,
  diver: 12,
  dive: 30,
};
const place = { x: 89.123, y: 35, z: -52.456 };
const chief: Duel = {
  ...{ hp: 90, of: 120, act: SPECIAL.WHIRL, t: 200, low: true },
  rings: [{ ...ringAt(place), t: 100 }, ringAt({ x: 0, y: 0, z: 0 })],
  blades: [{ ...crescentAt(place, 2.4), t: 9 }, crescentAt(place, 6.2, true)],
};
const PARTS: Partial<Snapshot>[] = [
  {},
  { doors: [0, 1, 1] },
  { station: { phase: 3, team: 1, left: 127, used: 3 } },
  { doors: [1], station: { phase: 1, team: 0, left: 9, used: 0 } },
  {
    balls: [{ id: 1, by: NOBODY & 63, x: 1, y: 1, z: 1, dx: 0, dy: 0, dz: -1, burst: false }],
  },
];

describe('snapshot: the caves', () => {
  it('reads back at the end of any frame', () => {
    for (const part of PARTS) {
      const plain = decodeSnapshot(encodeSnapshot(frame(part)))!;
      expect(plain).not.toBeNull();
      expect(plain).not.toHaveProperty('caves');
      for (const w of [
        caves,
        { ...caves, chief },
        { ...caves, chief: { ...chief, rings: [], act: 0, t: 0, low: false } },
        { ...caves, part: 0 as const, found: 0, taken: 0, eggs: [], scene: -1, t: 0 },
      ]) {
        const got = decodeSnapshot(encodeSnapshot(frame({ ...part, caves: w })))!;
        expect(got).toEqual({ ...plain, caves: w });
      }
    }
  });

  it('adds its bytes alone, after the count of the doors', () => {
    const doors = { doors: [1, 0] };
    const [a, b] = [frame(doors), frame({ ...doors, caves })].map(f => encodeSnapshot(f));
    expect(b.byteLength).toBe(a.byteLength + SNAP_CAVES);
    // The balls' count, 0 here, is written before the doors in both.
    expect(new Uint8Array(b).slice(0, a.byteLength)).toEqual(new Uint8Array(a));
  });

  it('refuses a part that does not exist', () => {
    const b = encodeSnapshot(frame({ caves }));
    new Uint8Array(b)[b.byteLength - SNAP_CAVES] = 6;
    expect(decodeSnapshot(b)).toBeNull();
    // Nor a chief whose bytes are not there.
    new Uint8Array(b)[b.byteLength - SNAP_CAVES] = 5 | 64;
    expect(decodeSnapshot(b)).toBeNull();
  });
});
