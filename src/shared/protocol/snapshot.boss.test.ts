// The Dictator's fight on the wire (protocol/boss.ts): a byte of its own after the zone's, 0 in
// every other mode, else his phase, wave and guards standing, then his health as a u16.
import { describe, expect, it } from 'vitest';
import { BOSS_HP, PHASE } from '../boss/data';
import type { Snapshot } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { SNAP_BOSS } from './boss';
import { SNAP_ASSAULT } from './assault';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { SNAP_ZONE } from './zone';

const frame = (over: Partial<Snapshot> = {}): Snapshot => ({
  tick: 7,
  players: [player(0)],
  ...IDLE,
  ...over,
});

/** Where the Dictator's byte is in a one-player frame with both flags home. */
const AT = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE;

describe('snapshot: the Dictator', () => {
  it('round-trips each phase, wave, guards standing and his health', () => {
    for (const boss of [
      { phase: PHASE.THRONE, wave: 0, left: 0, hp: BOSS_HP },
      { phase: PHASE.THRONE, wave: 3, left: 5, hp: BOSS_HP },
      { phase: PHASE.SABER, wave: 3, left: 0, hp: 77 },
      { phase: PHASE.BUNKER, wave: 3, left: 0, hp: 0 },
    ]) {
      const back = decodeSnapshot(encodeSnapshot(frame({ boss, balls: [], doors: [0.5] })))!;
      expect(back.boss).toEqual(boss);
      expect(back.doors).toEqual([8 / 15]);
    }
  });

  it('is a byte, 0, in every other mode, and three bytes with him', () => {
    expect(SNAP_BOSS).toBe(1);
    expect(bytes(encodeSnapshot(frame()))[AT]).toBe(0);
    expect(decodeSnapshot(encodeSnapshot(frame()))).not.toHaveProperty('boss');
    const buf = bytes(encodeSnapshot(frame({ boss: { phase: 2, wave: 3, left: 0, hp: 300 } })));
    expect(buf).toHaveLength(AT + 3 + SNAP_ASSAULT);
    expect(buf.slice(AT)).toEqual([2 | (3 << 2), 1, 44, 0]);
  });

  it('caps the guards at 15, and refuses a byte with no phase, or a frame cut in his health', () => {
    const many = decodeSnapshot(
      encodeSnapshot(frame({ boss: { phase: 1, wave: 1, left: 40, hp: 1 } })),
    );
    expect(many?.boss?.left).toBe(15);
    const buf = new Uint8Array(encodeSnapshot(frame()));
    buf[AT] = 4;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
    const his = new Uint8Array(
      encodeSnapshot(frame({ boss: { phase: 1, wave: 1, left: 3, hp: 9 } })),
    );
    expect(decodeSnapshot(his.slice(0, AT + 2).buffer)).toBeNull();
  });
});
