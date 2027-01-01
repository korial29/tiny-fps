// The Dictator's fight on the wire (protocol/boss.ts): a byte of its own after the zone's, 0 in
// every other mode, else his phase and wave, his guards standing and his act, his health, his act's
// time, his mark, his lightning, his balls of energy and the stones of his shell.
import { describe, expect, it } from 'vitest';
import { ACT, BARS, PHASE } from '../boss/data';
import { SPECIAL } from '../caves/chief/data';
import type { Duel } from '../caves/chief/state';
import { burst } from '../boss/orbs';
import { WHOLE } from '../boss/stones';
import type { BossState, Snapshot } from '../types';
import { IDLE } from '../../../test/teams';
import { bytes, player } from '../../../test/snapshot';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { duelBytes } from './chief';
import {
  bossBytes,
  BURSTS_MAX,
  SNAP_BOSS,
  SNAP_BURST,
  SNAP_HIM,
  SNAP_STRIKE,
  STRIKES_MAX,
} from './boss';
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

/** His state on the wire, plain but for `over`. */
const him = (over: Partial<BossState> = {}): BossState => ({
  phase: PHASE.THRONE,
  wave: 1,
  left: 3,
  hp: 9,
  act: ACT.FIGHT,
  t: 0,
  foe: -1,
  strikes: [],
  stones: WHOLE,
  bursts: [],
  ...over,
});

describe('snapshot: the Dictator', () => {
  it('round-trips each phase, wave, guards standing, his health, his act and his mark', () => {
    for (const boss of [
      him({ wave: 0, left: 0, hp: BARS[PHASE.SABER] }),
      him({ wave: 3, left: 5 }),
      him({ phase: PHASE.SABER, wave: 3, left: 0, hp: 77, act: ACT.WINDUP, t: 44, foe: 6 }),
      him({ phase: PHASE.SABER, wave: 3, left: 0, act: ACT.AIM, t: 48, foe: 2 }),
      him({ phase: PHASE.STORM, wave: 3, act: ACT.SINK, t: 240, foe: 0 }),
      him({ phase: PHASE.SHELL, wave: 3, left: 0, hp: 0, act: ACT.BROKEN, t: 720, stones: 0 }),
    ]) {
      const back = decodeSnapshot(encodeSnapshot(frame({ boss, balls: [], doors: [0.5] })))!;
      expect(back.boss).toEqual(boss);
      expect(back.doors).toEqual([8 / 15]);
    }
  });

  it('carries the guards’ chief while he fights alone, after all the rest, and refuses his bytes cut short', () => {
    const p = { x: 1.25, y: 0, z: -3.5, t: 12 };
    const chief: Duel = {
      ...{ hp: 97, of: 128, act: SPECIAL.WHIRL, t: 33, low: true },
      ...{ rings: [p, p], blades: [{ ...p, yaw: 0, back: true }] },
    };
    for (const boss of [
      him({ wave: 3, left: 1, chief }),
      him({ wave: 3, left: 1, chief: { ...chief, act: 0, t: 0, rings: [], blades: [] } }),
      him({ wave: 3, chief, strikes: [{ x: 1, y: 2, z: 3, t: 4 }] }),
    ]) {
      const whole = encodeSnapshot(frame({ boss }));
      expect(decodeSnapshot(whole)!.boss).toEqual(boss);
      const cut = new Uint8Array(whole);
      const at = AT + bossBytes(boss) - 1 - duelBytes(boss.chief);
      expect(cut[at]).toBe(duelBytes(boss.chief));
      cut[at]--;
      expect(decodeSnapshot(cut.buffer)).toBeNull();
    }
  });

  it('carries his lightning, STRIKES_MAX bolts at most, and an act running never as over', () => {
    const strikes = Array.from({ length: STRIKES_MAX + 3 }, (_, k) => ({
      x: k - 7.25,
      y: 0.5,
      z: -k,
      t: 66 - k,
    }));
    const boss = him({ phase: PHASE.STORM, act: ACT.CAST, t: 1, strikes });
    const back = decodeSnapshot(encodeSnapshot(frame({ boss })))!.boss!;
    expect(back.strikes.map(s => ({ ...s, z: s.z + 0 }))).toEqual(
      strikes.slice(0, STRIKES_MAX).map(s => ({ ...s, z: s.z + 0 })),
    );
    expect(back.t).toBe(4);
  });

  it('carries each burst of balls to the tick and the step, BURSTS_MAX at most, and the stones left', () => {
    const bursts = Array.from({ length: BURSTS_MAX + 2 }, (_, k) => ({
      ...burst(k % 5, k - 6.3, 0.02 * k - 0.1, k * 37),
      t: 31 * k,
    }));
    const boss = him({
      phase: PHASE.SHELL,
      act: ACT.ORBS,
      strikes: [{ x: 1, y: 0, z: 1, t: 9 }],
      stones: 0xa50f3c,
      bursts,
    });
    const buf = encodeSnapshot(frame({ boss }));
    expect(bytes(buf)).toHaveLength(
      AT + SNAP_HIM + SNAP_STRIKE + BURSTS_MAX * SNAP_BURST + SNAP_ASSAULT,
    );
    expect(decodeSnapshot(buf)!.boss).toEqual({ ...boss, bursts: bursts.slice(0, BURSTS_MAX) });
    expect(decodeSnapshot(buf.slice(0, AT + SNAP_HIM + SNAP_STRIKE + 9))).toBeNull();
  });

  it('is a byte, 0, in every other mode, and eleven bytes with him', () => {
    expect(SNAP_BOSS).toBe(1);
    expect(bytes(encodeSnapshot(frame()))[AT]).toBe(0);
    expect(decodeSnapshot(encodeSnapshot(frame()))).not.toHaveProperty('boss');
    const boss = him({ phase: PHASE.SABER, wave: 3, left: 0, hp: 300, act: ACT.KNEEL, t: 8 });
    const buf = bytes(encodeSnapshot(frame({ boss })));
    expect(buf).toHaveLength(AT + SNAP_HIM + SNAP_ASSAULT);
    expect(buf.slice(AT)).toEqual([
      2 | (3 << 3),
      ACT.KNEEL << 4,
      1,
      44,
      2,
      255,
      0,
      0,
      255,
      255,
      255,
      0,
    ]);
  });

  it('caps the guards at 15, and refuses a byte with no phase, or a frame cut short', () => {
    const many = decodeSnapshot(encodeSnapshot(frame({ boss: him({ left: 40 }) })));
    expect(many?.boss?.left).toBe(15);
    const buf = new Uint8Array(encodeSnapshot(frame()));
    buf[AT] = 8;
    expect(decodeSnapshot(buf.buffer)).toBeNull();
    const his = new Uint8Array(
      encodeSnapshot(frame({ boss: him({ strikes: [{ x: 1, y: 0, z: 1, t: 9 }] }) })),
    );
    expect(decodeSnapshot(his.slice(0, AT + 2).buffer)).toBeNull();
    expect(decodeSnapshot(his.slice(0, AT + SNAP_HIM + 3).buffer)).toBeNull();
  });
});
