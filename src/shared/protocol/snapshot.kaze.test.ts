// Kazehime's fight on the wire (protocol/boss.ts, protocol/kaze.ts): her phases and acts past the Dreadnought's,
// then her own bytes: her shrines, her gust, her eye, her updrafts, her lane, her blades.
import { describe, expect, it } from 'vitest';
import { bytes, player } from '../../../test/snapshot';
import { IDLE } from '../../../test/teams';
import { ACT, BARS, PHASE } from '../boss/data';
import { GALE } from '../boss/kaze/data';
import { gale } from '../boss/kaze/gales';
import { yawOff, yawOn } from '../boss/orbs';
import type { BossState, KazeState } from '../types';
import { SNAP_HIM } from './boss';
import { SNAP_HEAD, SNAP_MATCH, SNAP_PLAYER } from './constants';
import { decodeSnapshot } from './decode';
import { encodeSnapshot } from './encode';
import {
  SNAP_DRAFT,
  SNAP_EYE,
  SNAP_GALE,
  SNAP_GUST,
  SNAP_KAZE,
  SNAP_LANE,
  SNAP_SHRINE,
} from './kaze';
import { SNAP_ZONE } from './zone';

const AT = SNAP_HEAD + SNAP_PLAYER + SNAP_MATCH + 2 + SNAP_ZONE;
const yaw = (a: number) => yawOff(yawOn(a));

const wind = (over: Partial<BossState> = {}, her: Partial<KazeState> = {}): BossState => ({
  ...{ phase: PHASE.SUMMONING, wave: 0, left: 0, hp: BARS[PHASE.SUMMONING] },
  ...{ act: ACT.FIGHT, t: 0, foe: -1, strikes: [], stones: 0, bursts: [] },
  kaze: { round: 1, shrines: [], gales: [], drafts: [], ...her },
  ...over,
});
const encode = (boss: BossState) =>
  encodeSnapshot({ tick: 7, players: [player(0)], ...IDLE, boss });
const back = (boss: BossState) => decodeSnapshot(encode(boss))?.boss;

const ALL: Partial<KazeState> = {
  shrines: [
    { id: 8, priest: 5, hp: 24 },
    { id: 9, priest: -1, hp: 3 },
    { id: -1, priest: -1, hp: 0 },
  ],
  gust: { yaw: yaw(2), t: 150 },
  eye: { x: -3.25, z: 7.5, r: 8.93 },
  drafts: [
    { x: 1.5, z: -2.25, t: 0 },
    { x: -4, z: 3, t: 629 },
  ],
  lane: { x: 12.34, z: -5.6, yaw: yaw(-1), run: 17.25 },
  gales: Object.values(GALE).map((k, i) => ({ ...gale(k, i, 5.6, 3 - i * 3.21, i), t: 40 * i })),
};

describe('snapshot: Kazehime', () => {
  it('round-trips both phases and every act of her own', () => {
    const own = Object.values(ACT).filter(a => a >= ACT.SUMMON && a <= ACT.SPENT);
    expect(own).toHaveLength(9);
    for (const phase of [PHASE.SUMMONING, PHASE.EYE]) {
      for (const act of [ACT.FIGHT, ACT.KNEEL, ACT.BROKEN, ACT.RISE, ...own]) {
        const boss = wind({ phase, act, t: 44, foe: 2 });
        expect(back(boss)).toEqual(boss);
      }
    }
  });

  it('round-trips each thing of hers alone and all together, in the bytes it says', () => {
    const plain = encode(wind()).byteLength;
    for (const [key, size] of [
      ['shrines', 3 * SNAP_SHRINE],
      ['gust', SNAP_GUST],
      ['eye', SNAP_EYE],
      ['drafts', 2 * SNAP_DRAFT],
      ['lane', SNAP_LANE],
      ['gales', 4 * SNAP_GALE],
    ] as const) {
      const boss = wind({ phase: PHASE.EYE }, { [key]: ALL[key] });
      expect(back(boss)).toEqual(boss);
      expect(encode(boss).byteLength).toBe(plain + size);
    }
    const boss = wind({}, ALL);
    expect(back(boss)).toEqual(boss);
  });

  it('turns down another boss’s act, a throw of no kind and a frame cut short', () => {
    const good = bytes(encode(wind({}, ALL)));
    const bad = (at: number, value: number) => {
      const buf = good.slice();
      buf[at] = value;
      return decodeSnapshot(new Uint8Array(buf).buffer);
    };
    expect(decodeSnapshot(new Uint8Array(good).buffer)).not.toBeNull();
    expect(bad(AT + 1, ACT.WINDUP << 4)).toBeNull();
    expect(bad(AT + SNAP_HIM + 1, 13)).toBeNull();
    const own = SNAP_KAZE + 3 * SNAP_SHRINE + SNAP_GUST + SNAP_EYE + 2 * SNAP_DRAFT + SNAP_LANE;
    const last = AT + SNAP_HIM + own + 3 * SNAP_GALE;
    expect(bad(last, 4 << 4)).toBeNull();
    for (let n = AT + SNAP_HIM; n < last + SNAP_GALE; n++) {
      expect(decodeSnapshot(new Uint8Array(good.slice(0, n)).buffer)).toBeNull();
    }
  });
});
