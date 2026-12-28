// The infiltration's bytes in a snapshot (infiltration/), the frame's last ones, in a room that plays
// it alone: every other mode's frame has none and keeps its bytes. A byte or two a field: ALERT plus
// one (never 0), the lives left, whether the officer was seen, the guards' most filled doubt (0 to
// 255), whose it is plus one (0 for none), and the guards who know he is there (u16, a bit an id).
// Then SNAP_LAMP bytes a searchlight, in the order of FortDef.searchlights: the middle of its pool (three
// i16, POOL_STEPS a metre) and whether it shines; a byte a weak spot, in the order of FortDef.weak: the blows it
// took, and 128 once open. The frame's very last byte counts the searchlights (low half) and the weak
// spots (high half): the decoder reads it first, and so knows where the section starts. The escape's frames
// (escape/) have one byte more after it, SNAP_ESCAPE: 0xe0, the step (3 bits) and the finds taken (2 bits). No count
// reads as high, a fort having 8 weak spots at most.
import type { EscapeWire } from '../escape/state';
import { STEP } from '../escape/types';
import type { Step } from '../escape/types';
import { POOL_STEPS } from '../infiltration/pools';
import { ALERT } from '../infiltration/types';
import type { LampState, SneakState } from '../infiltration/types';
import type { WeakWire } from '../weak/state';

/** The infiltration's bytes, at the end of its frames, the count at their end included, and those of each searchlight and weak spot before it. */
export const SNAP_SNEAK = 8;
export const SNAP_LAMP = 7;
export const SNAP_WEAK = 1;
export const SNAP_ESCAPE = 1;
/** The fields' own, before the searchlights'. */
const HEAD = 7;

const bytesOf = (lamps: number, weak: number): number =>
  SNAP_SNEAK + SNAP_LAMP * lamps + SNAP_WEAK * weak;

/** What the escape's byte starts with, over any count. */
const ESCAPE = 0xe0;
/** The bytes after the count: the escape's, when the frame ends with it. */
const tailOf = (v: DataView): number => (v.getUint8(v.byteLength - 1) >= ESCAPE ? SNAP_ESCAPE : 0);

/** The escape's byte read, null when it is none. */
const readEscape = (b: number): EscapeWire | null => {
  const [step, found] = [(b >> 2) & 7, b & 3];
  return step > STEP.FLIGHT ? null : { step: step as Step, found };
};

/** The bytes of Snapshot.sneak: 0 in every other mode. */
export const sneakBytes = (s: SneakState | undefined): number =>
  s ? bytesOf(s.lamps?.length ?? 0, s.weak?.length ?? 0) + (s.escape ? SNAP_ESCAPE : 0) : 0;

/** The bytes of the infiltration that ends the frame `v`, of the `n` left there, as its last one counts them; 0 when they are none. */
export const sneakAt = (v: DataView, n: number): number => {
  const tail = n > SNAP_SNEAK ? tailOf(v) : 0;
  const count = n < SNAP_SNEAK ? 0 : v.getUint8(v.byteLength - 1 - tail);
  const bytes = bytesOf(count & 15, count >> 4) + tail;
  return n < bytes ? 0 : bytes;
};

/** Writes Snapshot.sneak at `o`. */
export const writeSneak = (v: DataView, o: number, s: SneakState): void => {
  v.setUint8(o, s.alert + 1);
  v.setUint8(o + 1, s.lives);
  v.setUint8(o + 2, +s.seen);
  v.setUint8(o + 3, Math.round(s.doubt * 255));
  v.setUint8(o + 4, s.by + 1);
  v.setUint16(o + 5, s.aware);
  s.lamps?.forEach((l, k) => {
    const at = o + HEAD + k * SNAP_LAMP;
    [l.x, l.y, l.z].forEach((c, i) => v.setInt16(at + 2 * i, Math.round(c * POOL_STEPS)));
    v.setUint8(at + 6, +l.lit);
  });
  const [lamps, weak] = [s.lamps?.length ?? 0, s.weak?.length ?? 0];
  const at = o + HEAD + lamps * SNAP_LAMP;
  s.weak?.forEach((k, i) => v.setUint8(at + i * SNAP_WEAK, k.blows | (+k.open << 7)));
  v.setUint8(at + weak * SNAP_WEAK, lamps | (weak << 4));
  if (s.escape) {
    v.setUint8(at + weak * SNAP_WEAK + 1, ESCAPE | (s.escape.step << 2) | s.escape.found);
  }
};

/** Snapshot.sneak read from `o` to the frame's end, null when the bytes there are none. */
export const readSneak = (v: DataView, o: number): SneakState | null => {
  const alert = v.getUint8(o) - 1;
  const seen = v.getUint8(o + 2);
  if (alert < ALERT.CALM || alert > ALERT.ALARM || seen > 1) {
    return null;
  }
  const tail = tailOf(v);
  const escape = tail ? readEscape(v.getUint8(v.byteLength - 1)) : undefined;
  if (escape === null) {
    return null;
  }
  const lamps: LampState[] = [];
  const count = v.getUint8(v.byteLength - 1 - tail);
  const end = o + HEAD + (count & 15) * SNAP_LAMP;
  for (let at = o + HEAD; at < end; at += SNAP_LAMP) {
    const [x, y, z] = [0, 2, 4].map(i => v.getInt16(at + i) / POOL_STEPS);
    const lit = v.getUint8(at + 6);
    if (lit > 1) {
      return null;
    }
    lamps.push({ x, y, z, lit: lit === 1 });
  }
  const weak = Array.from({ length: count >> 4 }, (_, k): WeakWire => {
    const b = v.getUint8(end + k * SNAP_WEAK);
    return { blows: b & 127, open: b > 127 };
  });
  return {
    alert,
    lives: v.getUint8(o + 1),
    seen: seen === 1,
    doubt: v.getUint8(o + 3) / 255,
    by: v.getUint8(o + 4) - 1,
    aware: v.getUint16(o + 5),
    ...(lamps.length ? { lamps } : {}),
    ...(weak.length ? { weak } : {}),
    ...(escape ? { escape } : {}),
  };
};
