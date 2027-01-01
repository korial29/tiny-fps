// A boss's bytes in a snapshot (boss/), after the zone's in every frame, a field of their own.
// One byte, 0 for a room with no boss (every other mode), else bits 0-2 the PHASE's low bits, bits 3-4
// the throne's wave (0 to 3), bits 5-6 the ACT's high bits and bit 7 the PHASE's high bit: 15 phases and
// 64 acts for all the bosses. With a boss then: the guards standing (bits 0-3, 15 at most)
// and the ACT's low bits (bits 4-7), the health left of his bar (u16), the ticks left in his act over T_STEP
// (u8), his mark's id (u8, NO_FOE for none), his lightning's count (u8), his balls' bursts' (u8), the
// stones of his shell (u24, a bit each), then SNAP_STRIKE bytes a bolt: x, y, z (i16, over CM a metre)
// and its ticks left (u8); and SNAP_BURST bytes a burst: its kind (bits 12-15) and its age in ticks, exact
// (bits 0-11), its yaw (u16, YAW_STEPS a turn), its pitch (i16, PITCH_STEPS a radian), its seed (u8).
// In the Jarl's phases, his own bytes last (protocol/jarl.ts), in the Dreadnought's its own (protocol/dread.ts), in Kazehime's
// hers (protocol/kaze.ts). While the guards' chief fights alone in the throne's last wave (BossState.chief), bit 7 of the lightning's
// count says so, and after all these come how many bytes his are (u8) and they themselves (protocol/chief.ts).
import { PITCH_STEPS, yawOff, yawOn } from '../boss/orbs';
import { BOSSES, bossIn } from '../boss/kinds';
import type { Duel } from '../caves/chief/state';
import type { BossState, Burst, DreadState, JarlState, KazeState, Strike } from '../types';
import { duelBytes, readDuel, writeDuel } from './chief';
import { dreadBytes, readDread, writeDread } from './dread';
import { jarlBytes, readJarl, writeJarl } from './jarl';
import { kazeBytes, readKaze, writeKaze } from './kaze';

/** Snapshot.boss's bytes with no boss: its byte, 0. */
export const SNAP_BOSS = 1;

/** The bytes of a boss with no lightning nor ball, those of each bolt, and those of each burst. */
export const [SNAP_HIM, SNAP_STRIKE, SNAP_BURST] = [11, 7, 7];

/** The most bolts a snapshot carries. */
export const STRIKES_MAX = 12;
/** The most bursts of balls. */
export const BURSTS_MAX = 16;

/** Beside the lightning's count: the guards' chief's bytes come last. */
const DUEL = 128;

/** Ticks a step of his act's time, steps a metre of a bolt's place, the mark's byte with none. */
const [T_STEP, CM, NO_FOE] = [4, 100, 255];

/** The Jarl's bytes are there in his phases alone; with nothing to tell, they say so. */
const PLAIN: JarlState = { back: false, fed: 0 };
const own = (boss: BossState): JarlState | undefined =>
  bossIn(boss.phase) === 'jarl' ? (boss.jarl ?? PLAIN) : undefined;

/** The Dreadnought's, the same way. */
const COLD: DreadState = { heat: 0, line: 0, arc: 0, twin: false, rings: [] };
const its = (boss: BossState): DreadState | undefined =>
  bossIn(boss.phase) === 'dreadnought' ? (boss.dread ?? COLD) : undefined;

/** Kazehime's. */
const CALM: KazeState = { round: 0, shrines: [], gales: [], drafts: [] };
const hers = (boss: BossState): KazeState | undefined =>
  bossIn(boss.phase) === 'kazehime' ? (boss.kaze ?? CALM) : undefined;

const count = (boss: BossState) => Math.min(STRIKES_MAX, boss.strikes.length);
const thrown = (boss: BossState) => Math.min(BURSTS_MAX, boss.bursts.length);

/** Those of a boss alone, the guards' chief's not counted. */
const alone = (boss: BossState): number =>
  SNAP_HIM +
  SNAP_STRIKE * count(boss) +
  SNAP_BURST * thrown(boss) +
  jarlBytes(own(boss)) +
  dreadBytes(its(boss)) +
  kazeBytes(hers(boss));

/** The bytes of Snapshot.boss at a frame's tail. */
export const bossBytes = (boss: BossState | undefined): number =>
  boss ? alone(boss) + (boss.chief ? 1 + duelBytes(boss.chief) : 0) : SNAP_BOSS;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));

/** Writes Snapshot.boss at `o`. */
export const writeBoss = (v: DataView, o: number, boss: BossState | undefined): void => {
  if (!boss) {
    v.setUint8(o, 0);
    return;
  }
  v.setUint8(
    o,
    (boss.phase & 7) |
      ((boss.wave & 3) << 3) |
      (((boss.act >> 4) & 3) << 5) |
      (((boss.phase >> 3) & 1) << 7),
  );
  v.setUint8(o + 1, clamp(boss.left, 15) | ((boss.act & 15) << 4));
  v.setUint16(o + 2, clamp(boss.hp, 0xffff));
  // Up, so that an act still running never reads as over.
  v.setUint8(o + 4, clamp(Math.ceil(boss.t / T_STEP), 255));
  v.setUint8(o + 5, boss.foe < 0 ? NO_FOE : boss.foe);
  const n = count(boss);
  v.setUint8(o + 6, n | (boss.chief ? DUEL : 0));
  const m = thrown(boss);
  v.setUint8(o + 7, m);
  v.setUint8(o + 8, (boss.stones >> 16) & 255);
  v.setUint16(o + 9, boss.stones & 0xffff);
  for (let k = 0; k < n; k++) {
    const [s, at] = [boss.strikes[k], o + SNAP_HIM + k * SNAP_STRIKE];
    v.setInt16(at, Math.round(s.x * CM));
    v.setInt16(at + 2, Math.round(s.y * CM));
    v.setInt16(at + 4, Math.round(s.z * CM));
    v.setUint8(at + 6, clamp(s.t, 255));
  }
  for (let k = 0; k < m; k++) {
    const [b, at] = [boss.bursts[k], o + SNAP_HIM + n * SNAP_STRIKE + k * SNAP_BURST];
    v.setUint16(at, (b.kind << 12) | clamp(b.t, 0xfff));
    v.setUint16(at + 2, yawOn(b.yaw));
    v.setInt16(at + 4, Math.round(b.pitch * PITCH_STEPS));
    v.setUint8(at + 6, b.seed);
  }
  const his = own(boss);
  if (his) {
    writeJarl(v, o + SNAP_HIM + n * SNAP_STRIKE + m * SNAP_BURST, his);
  }
  const machine = its(boss);
  if (machine) {
    writeDread(v, o + SNAP_HIM + n * SNAP_STRIKE + m * SNAP_BURST, machine);
  }
  const goddess = hers(boss);
  if (goddess) {
    writeKaze(v, o + SNAP_HIM + n * SNAP_STRIKE + m * SNAP_BURST, goddess);
  }
  if (boss.chief) {
    const [at, size] = [o + alone(boss), duelBytes(boss.chief)];
    v.setUint8(at, size);
    writeDuel(v, at + 1 + size, boss.chief);
  }
};

/** The guards' chief read at `o`, and his bytes; null for bytes that are not his. */
const readChief = (v: DataView, o: number): [Duel, number] | null => {
  const size = o < v.byteLength ? v.getUint8(o) : 0;
  const end = o + 1 + size;
  const duel = size && end <= v.byteLength ? readDuel(v, end) : null;
  return duel && duelBytes(duel) === size ? [duel, 1 + size] : null;
};

/**
 * Snapshot.boss read at `o` and its bytes: undefined for no boss, null for bytes that are none
 * (a phase or an act that is nobody's, too many bolts or bursts, or a frame cut short).
 */
export const readBoss = (
  v: DataView,
  o: number,
): [boss: BossState | undefined, bytes: number] | null => {
  if (o >= v.byteLength) {
    return null;
  }
  const b = v.getUint8(o);
  if (b === 0) {
    return [undefined, SNAP_BOSS];
  }
  const phase = (b & 7) | ((b >> 7) << 3);
  const kind = bossIn(phase);
  if (!kind || o + SNAP_HIM > v.byteLength) {
    return null;
  }
  const act = (v.getUint8(o + 1) >> 4) | (((b >> 5) & 3) << 4);
  if (!BOSSES[kind].plays(act)) {
    return null;
  }
  const [n, m] = [v.getUint8(o + 6) & ~DUEL, v.getUint8(o + 7)];
  const bytes = SNAP_HIM + n * SNAP_STRIKE + m * SNAP_BURST;
  if (n > STRIKES_MAX || m > BURSTS_MAX || o + bytes > v.byteLength) {
    return null;
  }
  const his = kind === 'jarl' ? readJarl(v, o + bytes) : undefined;
  const machine = kind === 'dreadnought' ? readDread(v, o + bytes) : undefined;
  const goddess = kind === 'kazehime' ? readKaze(v, o + bytes) : undefined;
  if (his === null || machine === null || goddess === null) {
    return null;
  }
  const all = bytes + (his?.[1] ?? machine?.[1] ?? goddess?.[1] ?? 0);
  const chief = v.getUint8(o + 6) & DUEL ? readChief(v, o + all) : undefined;
  if (chief === null) {
    return null;
  }
  const strikes = Array.from({ length: n }, (_, k): Strike => {
    const at = o + SNAP_HIM + k * SNAP_STRIKE;
    return {
      x: v.getInt16(at) / CM,
      y: v.getInt16(at + 2) / CM,
      z: v.getInt16(at + 4) / CM,
      t: v.getUint8(at + 6),
    };
  });
  const bursts = Array.from({ length: m }, (_, k): Burst => {
    const at = o + SNAP_HIM + n * SNAP_STRIKE + k * SNAP_BURST;
    const head = v.getUint16(at);
    return {
      kind: head >> 12,
      t: head & 0xfff,
      yaw: yawOff(v.getUint16(at + 2)),
      pitch: v.getInt16(at + 4) / PITCH_STEPS,
      seed: v.getUint8(at + 6),
    };
  });
  const [low, foe] = [v.getUint8(o + 1), v.getUint8(o + 5)];
  return [
    {
      phase,
      wave: (b >> 3) & 3,
      left: low & 15,
      hp: v.getUint16(o + 2),
      act,
      t: v.getUint8(o + 4) * T_STEP,
      foe: foe === NO_FOE ? -1 : foe,
      strikes,
      stones: (v.getUint8(o + 8) << 16) | v.getUint16(o + 9),
      bursts,
      ...(his ? { jarl: his[0] } : {}),
      ...(machine ? { dread: machine[0] } : {}),
      ...(goddess ? { kaze: goddess[0] } : {}),
      ...(chief ? { chief: chief[0] } : {}),
    },
    all + (chief?.[1] ?? 0),
  ];
};
