// The Dictator's bytes in a snapshot (boss/), after the zone's in every frame, a field of their own.
// One byte, 0 for a room with no Dictator (every other mode), else bits 0-1 the PHASE (1 to 3),
// bits 2-3 phase 1's wave (0 to 3), bits 4-7 its guards standing (15 at most); then, with a
// Dictator, his health as a u16.
import type { BossState } from '../types';

/** Snapshot.boss's bytes with no Dictator: its byte, 0. */
export const SNAP_BOSS = 1;

/** The bytes of Snapshot.boss at a frame's tail: SNAP_BOSS, and two more with a Dictator. */
export const bossBytes = (boss: BossState | undefined): number => SNAP_BOSS + (boss ? 2 : 0);

/** Writes Snapshot.boss at `o`. */
export const writeBoss = (v: DataView, o: number, boss: BossState | undefined): void => {
  if (!boss) {
    v.setUint8(o, 0);
    return;
  }
  v.setUint8(o, (boss.phase & 3) | ((boss.wave & 3) << 2) | (Math.min(15, boss.left) << 4));
  v.setUint16(o + 1, Math.max(0, Math.min(0xffff, Math.round(boss.hp))));
};

/**
 * Snapshot.boss read at `o` and its bytes: undefined for no Dictator, null for bytes that are none
 * (a phase 0 with other bits set, or a frame cut short).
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
    return [undefined, 1];
  }
  if (!(b & 3) || o + 3 > v.byteLength) {
    return null;
  }
  return [{ phase: b & 3, wave: (b >> 2) & 3, left: b >> 4, hp: v.getUint16(o + 1) }, 3];
};
