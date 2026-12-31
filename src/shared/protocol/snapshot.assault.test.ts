// The landing on the wire (protocol/assault.ts): a byte of its own after the Dictator's, 0 in every
// other mode, else its round, attacking team, summit lock and bunker count, then the clocks and each
// bunker's ticks held and fallen bit, its gunner and its gun's heat and overheat.
import { describe, expect, it } from 'vitest';
import { LEAD_TICKS } from '../assault';
import { NONE } from '../assault/data';
import { IDLE as NO_BARGE, freshLane } from '../assault/lanes';
import { NOBODY } from '../types';
import type { AssaultState, Snapshot } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { SNAP_ASSAULT } from './assault';
import { SNAP_BOSS } from './boss';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { SNAP_ZONE } from './zone';

const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 7,
  players: [player(0)],
  ...IDLE,
  ...over,
});

/** Where the landing's byte is in a one-player frame with both flags home. */
const AT = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE + SNAP_BOSS;

const bunker = (
  over: Partial<AssaultState['bunkers'][number]> = {},
): AssaultState['bunkers'][number] => ({ held: 0, fallen: false, ...over });

const gun = (over: Partial<AssaultState['guns'][number]> = {}): AssaultState['guns'][number] => ({
  gunner: NOBODY,
  heat: 0,
  hot: false,
  ...over,
});

const state = (over: Partial<AssaultState> = {}): AssaultState => ({
  round: 1,
  attack: 0,
  t: 0,
  bunkers: [bunker(), bunker()],
  guns: [gun(), gun()],
  shells: [],
  lanes: [
    { start: 0, off: 0, was: 0 },
    { start: 1200, off: 0, was: 1170 },
    { start: 600, off: 1164, was: 600 },
  ],
  locked: true,
  summit: 0,
  first: NONE,
  firstFell: 0,
  owed: false,
  ...over,
});

describe('snapshot: the landing', () => {
  it('round-trips its round, team, bunkers, summit and clocks', () => {
    for (const assault of [
      state(),
      state({
        t: 4321,
        bunkers: [bunker({ held: 900, fallen: true }), bunker({ held: 123 }), bunker()],
        // The bunkers' guns, then the nests'.
        guns: [
          gun({ gunner: 3, heat: 720, hot: true }),
          gun({ gunner: 0, heat: 431 }),
          gun({ heat: 12, hot: true }),
          gun({ gunner: 17 }),
          gun(),
          gun({ gunner: 5, heat: 1 }),
        ],
      }),
      state({ locked: false, summit: 1199, firstFell: 1, owed: true }),
      state({ t: 300, shells: [{ x: 47.23, y: 1.07, z: -3.5, hit: 390 }] }),
      state({ only: true, attack: 1, t: 17999 }),
      state({ round: 2, attack: 1, t: 21600, first: 13579, firstFell: 2, bunkers: [], guns: [] }),
    ]) {
      const back = decodeSnapshot(encodeSnapshot(frame({ assault, balls: [], doors: [0.5] })))!;
      expect(back.assault).toEqual(assault);
      expect(back.doors).toEqual([8 / 15]);
    }
  });

  it('round-trips a lane whose barge is at sea before its start, and lanes with none', () => {
    const first = { start: LEAD_TICKS, off: 0, was: 0 };
    for (const t of [0, LEAD_TICKS - 1]) {
      const assault = state({ t, lanes: [first, freshLane(), freshLane()] });
      const back = decodeSnapshot(encodeSnapshot(frame({ assault })))!.assault!;
      expect(back.lanes).toEqual([
        first,
        { start: NO_BARGE, off: 0, was: 0 },
        { start: NO_BARGE, off: 0, was: 0 },
      ]);
    }
  });

  it('is a byte, 0, in every other mode, and 9 bytes, 4 a lane, 2 a bunker, 3 a gun and 8 a shell with it', () => {
    expect(SNAP_ASSAULT).toBe(1);
    expect(bytes(encodeSnapshot(frame()))[AT]).toBe(0);
    expect(decodeSnapshot(encodeSnapshot(frame()))).not.toHaveProperty('assault');
    const buf = bytes(
      encodeSnapshot(
        frame({
          assault: state({
            shells: [{ x: 1, y: 0.02, z: -1, hit: 300 }],
            round: 2,
            attack: 1,
            t: 258,
            summit: 3,
            first: 1,
            firstFell: 2,
          }),
        }),
      ),
    );
    expect(buf).toHaveLength(AT + 9 + 12 + 10 + 8);
    expect(buf.slice(AT)).toEqual([
      2 | 4 | 8 | (2 << 4),
      1,
      2,
      0,
      3,
      0,
      1,
      2,
      3 | (2 << 3) | (1 << 6),
      // The lanes: set out, backing off after grounding and the one before, in six ticks.
      ...[0, 0, 0, 0],
      ...[1200 >> 8, 1200 & 255, 0, 6],
      ...[600 >> 8, 600 & 255, 34, 1],
      ...[0, 0],
      ...[0, 0],
      ...[NOBODY, 0, 0],
      ...[NOBODY, 0, 0],
      // The shell: its hit, its spot in centimetres.
      ...[1, 44, 0, 100, 0, 2, 255, 156],
    ]);
  });

  it('refuses a byte with no round, or a frame cut in its bunkers', () => {
    const buf = new Uint8Array(encodeSnapshot(frame()));
    buf[AT] = 4;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
    const cut = new Uint8Array(encodeSnapshot(frame({ assault: state() })));
    expect(decodeSnapshot(cut.slice(0, AT + 10).buffer)).toBeNull();
  });

  it('carries the announced shells: their hit ticks, their spots to the centimetre (issue #964)', () => {
    const shells = [
      { x: 61.07, y: 2.38, z: 117.95, hit: 21500 },
      { x: -24.5, y: 0.31, z: 4.02, hit: 21560 },
      { x: 12, y: 1, z: 60, hit: 21599 },
    ];
    for (const n of [0, 1, 3]) {
      const assault = state({ shells: shells.slice(0, n) });
      expect(decodeSnapshot(encodeSnapshot(frame({ assault })))!.assault!.shells).toEqual(
        shells.slice(0, n),
      );
    }
  });
});
