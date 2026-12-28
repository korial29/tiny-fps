// The infiltration's bytes in a snapshot (infiltration/), the frame's last ones, in a room that plays
// it alone: every other mode's frame has none and keeps its bytes. A byte or two a field: ALERT plus
// one (never 0), the lives left, whether the officer was seen, the guards' most filled doubt (0 to
// 255), whose it is plus one (0 for none), and the guards who know he is there (u16, a bit an id).
// Then SNAP_LAMP bytes a searchlight, in the order of FortDef.searchlights: the middle of its pool (three
// i16, POOL_STEPS a metre) and whether it shines. The balls' and doors' counts are always written before
// them, so the decoder finds where they start, and the lamps are counted by the bytes left.
import { POOL_STEPS } from '../infiltration/pools';
import { ALERT } from '../infiltration/types';
import type { LampState, SneakState } from '../infiltration/types';

/** The infiltration's bytes, at the end of its frames, and those of each searchlight after them. */
export const SNAP_SNEAK = 7;
export const SNAP_LAMP = 7;

/** The bytes of Snapshot.sneak: 0 in every other mode. */
export const sneakBytes = (s: SneakState | undefined): number =>
  s ? SNAP_SNEAK + SNAP_LAMP * (s.lamps?.length ?? 0) : 0;

/** Whether `n` bytes left at the end of a frame are an infiltration's. */
export const isSneak = (n: number): boolean =>
  n >= SNAP_SNEAK && (n - SNAP_SNEAK) % SNAP_LAMP === 0;

/** Writes Snapshot.sneak at `o`. */
export const writeSneak = (v: DataView, o: number, s: SneakState): void => {
  v.setUint8(o, s.alert + 1);
  v.setUint8(o + 1, s.lives);
  v.setUint8(o + 2, +s.seen);
  v.setUint8(o + 3, Math.round(s.doubt * 255));
  v.setUint8(o + 4, s.by + 1);
  v.setUint16(o + 5, s.aware);
  s.lamps?.forEach((l, k) => {
    const at = o + SNAP_SNEAK + k * SNAP_LAMP;
    [l.x, l.y, l.z].forEach((c, i) => v.setInt16(at + 2 * i, Math.round(c * POOL_STEPS)));
    v.setUint8(at + 6, +l.lit);
  });
};

/** Snapshot.sneak read from `o` to the frame's end, null when the bytes there are none. */
export const readSneak = (v: DataView, o: number): SneakState | null => {
  const alert = v.getUint8(o) - 1;
  const seen = v.getUint8(o + 2);
  if (alert < ALERT.CALM || alert > ALERT.ALARM || seen > 1) {
    return null;
  }
  const lamps: LampState[] = [];
  for (let at = o + SNAP_SNEAK; at < v.byteLength; at += SNAP_LAMP) {
    const [x, y, z] = [0, 2, 4].map(i => v.getInt16(at + i) / POOL_STEPS);
    const lit = v.getUint8(at + 6);
    if (lit > 1) {
      return null;
    }
    lamps.push({ x, y, z, lit: lit === 1 });
  }
  return {
    alert,
    lives: v.getUint8(o + 1),
    seen: seen === 1,
    doubt: v.getUint8(o + 3) / 255,
    by: v.getUint8(o + 4) - 1,
    aware: v.getUint16(o + 5),
    ...(lamps.length ? { lamps } : {}),
  };
};
