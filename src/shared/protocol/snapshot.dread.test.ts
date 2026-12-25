// The Dreadnought's fight on the wire (protocol/boss.ts, protocol/dread.ts): its phases and acts past the
// Jarl's, then its own bytes: its heat, its line, its rings on the floor, the last hit on its armour.
import { describe, expect, it } from 'vitest';
import { bytes, player } from '../../../test/snapshot';
import { IDLE } from '../../../test/teams';
import { ACT, BARS, PHASE } from '../boss/data';
import { PLATE } from '../boss/dread/data';
import { yawOff, yawOn } from '../boss/orbs';
import type { BossState, DreadState } from '../types';
import { SNAP_HIM } from './boss';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { decodeSnapshot } from './decode';
import { SNAP_DREAD, SNAP_HIT, SNAP_RING } from './dread';
import { encodeSnapshot } from './encode';
import { SNAP_ZONE } from './zone';

const AT = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE;
const yaw = (a: number) => yawOff(yawOn(a));

const dread = (over: Partial<BossState> = {}, its: Partial<DreadState> = {}): BossState => ({
  ...{ phase: PHASE.FORTRESS, wave: 0, left: 0, hp: BARS[PHASE.FORTRESS] },
  ...{ act: ACT.FIGHT, t: 0, foe: -1, strikes: [], stones: 0, bursts: [] },
  dread: { heat: 0, line: 0, arc: 0, twin: false, rings: [], ...its },
  ...over,
});

const encode = (boss: BossState) =>
  encodeSnapshot({ tick: 7, players: [player(0)], ...IDLE, boss });
const back = (boss: BossState) => decodeSnapshot(encode(boss))?.boss;

const RING = { x: 24.12, y: 15, z: 120.5, t: 119 };
const HIT = { n: 255, by: 3, plate: PLATE.SIDE, yaw: yaw(-2) };

describe('snapshot: the Dreadnought', () => {
  it('round-trips both phases and every act of its own', () => {
    const own = Object.values(ACT).filter(a => a >= ACT.WAKE && a <= ACT.BEAM);
    expect(own).toHaveLength(13);
    for (const phase of [PHASE.FORTRESS, PHASE.CORE]) {
      for (const act of [ACT.FIGHT, ACT.REST, ACT.KNEEL, ACT.BROKEN, ACT.RISE, ...own]) {
        const boss = dread({ phase, act, t: 44, foe: 2 });
        expect(back(boss)).toEqual(boss);
      }
    }
  });

  it('round-trips its heat, its line and what it still turns by, its rings, its hit and its missiles’ marks', () => {
    for (const its of [
      { heat: 3, line: yaw(4), arc: -1.35 },
      { line: yaw(1), arc: 6.283, twin: true },
      { rings: [RING, { ...RING, t: 3 }] },
      { hit: HIT },
      { heat: 2, twin: true, rings: [RING, RING, RING], hit: { ...HIT, plate: PLATE.BARE } },
    ]) {
      const boss = dread({ strikes: [{ x: 20, y: 15, z: 118.25, t: 61 }] }, its);
      expect(back(boss)).toEqual(boss);
    }
    expect(encode(dread({}, { rings: [RING], hit: HIT })).byteLength).toBe(
      encode(dread()).byteLength + SNAP_RING + SNAP_HIT,
    );
  });

  it('turns down another boss’s act, unknown flags, a plate of no kind and a frame cut short', () => {
    const good = bytes(encode(dread({}, { rings: [RING], hit: HIT })));
    const bad = (at: number, value: number) => {
      const buf = good.slice();
      buf[at] = value;
      return decodeSnapshot(new Uint8Array(buf).buffer);
    };
    expect(decodeSnapshot(new Uint8Array(good).buffer)).not.toBeNull();
    // The Dictator's wind-up in its phase, and an act past the last.
    expect(bad(AT + 1, ACT.WINDUP << 4)).toBeNull();
    expect(bad(AT, good[AT] | (3 << 5))).toBeNull();
    expect(bad(AT + SNAP_HIM, good[AT + SNAP_HIM] | 64)).toBeNull();
    expect(bad(AT + SNAP_HIM + SNAP_DREAD + SNAP_RING + 2, 3)).toBeNull();
    for (let n = 0; n < SNAP_DREAD + SNAP_RING + SNAP_HIT; n++) {
      const cut = good.slice(0, AT + SNAP_HIM + n);
      expect(decodeSnapshot(new Uint8Array(cut).buffer)).toBeNull();
    }
  });
});
