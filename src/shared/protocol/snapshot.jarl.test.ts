// The Jarl's fight on the wire (protocol/boss.ts, protocol/jarl.ts): his phases and acts past the
// Dictator's, then his own bytes: the axe in flight, the leap's mark, the red he holds.
import { describe, expect, it } from 'vitest';
import { bytes, player } from '../../../test/snapshot';
import { IDLE } from '../../../test/teams';
import { ACT, BARS, PHASE } from '../boss/data';
import { yawOff, yawOn } from '../boss/orbs';
import type { BossState, JarlState } from '../types';
import { SNAP_HIM } from './boss';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import { SNAP_AXE, SNAP_HELD, SNAP_JARL, SNAP_MARK } from './jarl';
import { SNAP_ZONE } from './zone';

const AT = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE;

const jarl = (over: Partial<BossState> = {}, his: Partial<JarlState> = {}): BossState => ({
  phase: PHASE.HUNT,
  wave: 0,
  left: 0,
  hp: BARS[PHASE.HUNT],
  act: ACT.FIGHT,
  t: 0,
  foe: -1,
  strikes: [],
  stones: 0,
  bursts: [],
  jarl: { back: false, fed: 0, ...his },
  ...over,
});

const read = (buf: readonly number[]) => decodeSnapshot(new Uint8Array(buf).buffer);
const encode = (boss: BossState) =>
  encodeSnapshot({ tick: 7, players: [player(0)], ...IDLE, boss });
const back = (boss: BossState) => decodeSnapshot(encode(boss))?.boss;

const AXE = { x: 41.25, y: -1.4, z: 188.02, yaw: yawOff(yawOn(-2)), back: false };
const MARK = { x: 60, y: 1.31, z: 201.5, t: 47 };
const HELD = { id: 3, x: 55.5, y: 2.1, z: 190.07 };

describe('snapshot: the Jarl', () => {
  it('round-trips both phases and every act of his', () => {
    for (const phase of [PHASE.HUNT, PHASE.RAGE]) {
      for (const act of [
        ...[ACT.FIGHT, ACT.REST, ACT.KNEEL, ACT.BROKEN, ACT.RISE],
        ...[ACT.INTRO, ACT.ORDER, ACT.WATCH],
      ]) {
        expect(back(jarl({ phase, act, t: 44, foe: 2 }))).toEqual(
          jarl({ phase, act, t: 44, foe: 2 }),
        );
      }
      for (let act: number = ACT.ROAR; act <= ACT.HOWL; act++) {
        expect(back(jarl({ phase, act }))).toEqual(jarl({ phase, act }));
      }
    }
  });

  it('round-trips the axe both ways, the mark, the red held, the sweep back and the points fed', () => {
    for (const his of [
      { axe: AXE },
      { axe: { ...AXE, back: true } },
      { mark: MARK },
      { held: HELD },
      { back: true, fed: 30 },
      { axe: AXE, mark: MARK, held: HELD, back: true, fed: 6 },
    ]) {
      const boss = jarl({ act: ACT.BARE }, his);
      expect(back(boss)).toEqual(boss);
    }
    const all = encode(jarl({}, { axe: AXE, mark: MARK, held: HELD })).byteLength;
    expect(all - encode(jarl()).byteLength).toBe(SNAP_AXE + SNAP_MARK + SNAP_HELD);
  });

  it('turns down a phase or an act that is nobody’s, unknown flags and a frame cut short', () => {
    const good = bytes(encode(jarl({}, { axe: AXE, held: HELD })));
    const bad = (at: number, value: number) => {
      const buf = good.slice();
      buf[at] = value;
      return read(buf);
    };
    expect(read(good.slice())).not.toBeNull();
    // Phase 7, phase 8 (the high bit alone), phase 15.
    expect(bad(AT, 7)).toBeNull();
    expect(bad(AT, 0x80)).toBeNull();
    expect(bad(AT, 0x87)).toBeNull();
    // An act of 51, one past the last, one between his and those, and the Dictator's own wind-up (2) in his phase.
    const past = good.slice();
    [past[AT], past[AT + 1]] = [5 | (3 << 5), 3 << 4];
    expect(read(past)).toBeNull();
    expect(bad(AT, 5 | (2 << 5))).toBeNull();
    expect(bad(AT + 1, ACT.WINDUP << 4)).toBeNull();
    // The Jarl's roar (14) in the Dictator's phase 2.
    const his = bytes(encode({ ...jarl(), phase: PHASE.SABER, jarl: undefined })).slice();
    his[AT + 1] = ACT.ROAR << 4;
    expect(read(his)).toBeNull();
    // A flag of no meaning, and an axe on its way back that is not out.
    expect(bad(AT + SNAP_HIM, 32)).toBeNull();
    expect(bad(AT + SNAP_HIM, 2)).toBeNull();
    // Cut anywhere in his bytes.
    for (let n = 1; n <= SNAP_JARL + SNAP_AXE + SNAP_HELD; n++) {
      expect(read(good.slice(0, AT + SNAP_HIM + n - 1))).toBeNull();
    }
  });
});
