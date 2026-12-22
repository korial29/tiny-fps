// The landing on the wire (protocol/assault.ts): a byte of its own after the Dictator's, 0 in every
// other mode, else its round, attacking team, summit lock and bunker count, then the clocks and each
// bunker's ticks held and fallen bit, its gunner and its gun's heat and overheat.
import { describe, expect, it } from 'vitest';
import { NONE } from '../assault/data';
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
  lanes: [
    { start: 0, off: 0, was: 0 },
    { start: 1200, off: 0, was: 1170 },
    { start: 600, off: 1164, was: 600 },
  ],
  locked: true,
  summit: 0,
  first: NONE,
  firstFell: 0,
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
      state({ locked: false, summit: 1199, firstFell: 1 }),
      state({ t: 300, shell: { x: 47.23, y: 1.07, z: -3.5, hit: 390 } }),
      state({ round: 2, attack: 1, t: 21600, first: 13579, firstFell: 2, bunkers: [], guns: [] }),
    ]) {
      const back = decodeSnapshot(encodeSnapshot(frame({ assault, balls: [], doors: [0.5] })))!;
      expect(back.assault).toEqual(assault);
      expect(back.doors).toEqual([8 / 15]);
    }
  });

  it('is a byte, 0, in every other mode, and 17 bytes, 4 a lane, 2 a bunker and 3 a gun with it', () => {
    expect(SNAP_ASSAULT).toBe(1);
    expect(bytes(encodeSnapshot(frame()))[AT]).toBe(0);
    expect(decodeSnapshot(encodeSnapshot(frame()))).not.toHaveProperty('assault');
    const buf = bytes(
      encodeSnapshot(
        frame({
          assault: state({ round: 2, attack: 1, t: 258, summit: 3, first: 1, firstFell: 2 }),
        }),
      ),
    );
    expect(buf).toHaveLength(AT + 17 + 12 + 10);
    expect(buf.slice(AT)).toEqual([
      2 | 4 | 8 | (2 << 4),
      1,
      2,
      0,
      3,
      0,
      1,
      2,
      // No shell: its tick 0xffff, its spot zeros.
      ...[255, 255, 0, 0, 0, 0, 0, 0],
      3 | (2 << 3),
      // The lanes: set out, backing off after grounding and the one before, in six ticks.
      ...[0, 0, 0, 0],
      ...[1200 >> 8, 1200 & 255, 0, 6],
      ...[600 >> 8, 600 & 255, 34, 1],
      ...[0, 0],
      ...[0, 0],
      ...[NOBODY, 0, 0],
      ...[NOBODY, 0, 0],
    ]);
  });

  it('refuses a byte with no round, or a frame cut in its bunkers', () => {
    const buf = new Uint8Array(encodeSnapshot(frame()));
    buf[AT] = 4;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
    const cut = new Uint8Array(encodeSnapshot(frame({ assault: state() })));
    expect(decodeSnapshot(cut.slice(0, AT + 10).buffer)).toBeNull();
  });

  it('carries the announced shell: its hit tick, its spot to the centimetre (issue #964)', () => {
    const shell = { x: 61.07, y: 2.38, z: 117.95, hit: 21599 };
    const back = decodeSnapshot(encodeSnapshot(frame({ assault: state({ shell }) })))!;
    expect(back.assault!.shell).toEqual(shell);
    const none = decodeSnapshot(encodeSnapshot(frame({ assault: state() })))!;
    expect(none.assault).not.toHaveProperty('shell');
  });
});
