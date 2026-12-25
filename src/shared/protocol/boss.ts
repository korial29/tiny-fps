// The Dictator's bytes in a snapshot (boss/), after the zone's in every frame, a field of their own.
// One byte, 0 for a room with no Dictator (every other mode), else bits 0-2 the PHASE (1 to 4) and
// bits 3-4 phase 1's wave (0 to 3). With a Dictator then: his guards standing (bits 0-3, 15 at most)
// and his ACT (bits 4-7), the health left of his bar (u16), the ticks left in his act over T_STEP
// (u8), his mark's id (u8, NO_FOE for none), his lightning's count (u8), and STRIKE bytes a bolt:
// x, y, z (i16, over CM a metre) and its ticks left (u8).
import type { BossState, Strike } from '../types';

/** Snapshot.boss's bytes with no Dictator: its byte, 0. */
export const SNAP_BOSS = 1;

/** The bytes of a Dictator with no lightning, and those of each bolt. */
export const [SNAP_HIM, SNAP_STRIKE] = [7, 7];

/** The most bolts a snapshot carries. */
export const STRIKES_MAX = 12;

/** Ticks a step of his act's time, steps a metre of a bolt's place, the mark's byte with none. */
const [T_STEP, CM, NO_FOE] = [4, 100, 255];

const count = (boss: BossState) => Math.min(STRIKES_MAX, boss.strikes.length);

/** The bytes of Snapshot.boss at a frame's tail. */
export const bossBytes = (boss: BossState | undefined): number =>
  boss ? SNAP_HIM + SNAP_STRIKE * count(boss) : SNAP_BOSS;

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, Math.round(n)));

/** Writes Snapshot.boss at `o`. */
export const writeBoss = (v: DataView, o: number, boss: BossState | undefined): void => {
  if (!boss) {
    v.setUint8(o, 0);
    return;
  }
  v.setUint8(o, (boss.phase & 7) | ((boss.wave & 3) << 3));
  v.setUint8(o + 1, clamp(boss.left, 15) | ((boss.act & 15) << 4));
  v.setUint16(o + 2, clamp(boss.hp, 0xffff));
  // Up, so that an act still running never reads as over.
  v.setUint8(o + 4, clamp(Math.ceil(boss.t / T_STEP), 255));
  v.setUint8(o + 5, boss.foe < 0 ? NO_FOE : boss.foe);
  const n = count(boss);
  v.setUint8(o + 6, n);
  for (let k = 0; k < n; k++) {
    const [s, at] = [boss.strikes[k], o + SNAP_HIM + k * SNAP_STRIKE];
    v.setInt16(at, Math.round(s.x * CM));
    v.setInt16(at + 2, Math.round(s.y * CM));
    v.setInt16(at + 4, Math.round(s.z * CM));
    v.setUint8(at + 6, clamp(s.t, 255));
  }
};

/**
 * Snapshot.boss read at `o` and its bytes: undefined for no Dictator, null for bytes that are none
 * (a phase 0 with other bits set, too many bolts, or a frame cut short).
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
  if (!(b & 7) || o + SNAP_HIM > v.byteLength) {
    return null;
  }
  const n = v.getUint8(o + 6);
  const bytes = SNAP_HIM + n * SNAP_STRIKE;
  if (n > STRIKES_MAX || o + bytes > v.byteLength) {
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
  const [low, foe] = [v.getUint8(o + 1), v.getUint8(o + 5)];
  return [
    {
      phase: b & 7,
      wave: (b >> 3) & 3,
      left: low & 15,
      hp: v.getUint16(o + 2),
      act: low >> 4,
      t: v.getUint8(o + 4) * T_STEP,
      foe: foe === NO_FOE ? -1 : foe,
      strikes,
    },
    bytes,
  ];
};
