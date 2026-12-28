// The infiltration's bytes in a snapshot (infiltration/), the frame's last ones, in a room that plays
// it alone: every other mode's frame has none and keeps its bytes. A byte or two a field: ALERT plus
// one (never 0), the lives left, whether the officer was seen, the guards' most filled doubt (0 to
// 255), whose it is plus one (0 for none), and the guards who know he is there (u16, a bit an id).
// The balls' and doors' counts are always written before them, so the decoder finds where they start.
import { ALERT } from '../infiltration/types';
import type { SneakState } from '../infiltration/types';

/** The infiltration's bytes, at the end of its frames. */
export const SNAP_SNEAK = 7;

/** Writes Snapshot.sneak at `o`. */
export const writeSneak = (v: DataView, o: number, s: SneakState): void => {
  v.setUint8(o, s.alert + 1);
  v.setUint8(o + 1, s.lives);
  v.setUint8(o + 2, +s.seen);
  v.setUint8(o + 3, Math.round(s.doubt * 255));
  v.setUint8(o + 4, s.by + 1);
  v.setUint16(o + 5, s.aware);
};

/** Snapshot.sneak read at `o`, null when the bytes there are none. */
export const readSneak = (v: DataView, o: number): SneakState | null => {
  const alert = v.getUint8(o) - 1;
  const seen = v.getUint8(o + 2);
  if (alert < ALERT.CALM || alert > ALERT.ALARM || seen > 1) {
    return null;
  }
  return {
    alert,
    lives: v.getUint8(o + 1),
    seen: seen === 1,
    doubt: v.getUint8(o + 3) / 255,
    by: v.getUint8(o + 4) - 1,
    aware: v.getUint16(o + 5),
  };
};
