// The Jarl's own bytes in a snapshot (boss/jarl/), at the end of the boss's (protocol/boss.ts), in his
// phases alone. A byte of flags: bit 0 the axe is out, bit 1 on its way back, bit 2 the leap's mark,
// bit 3 he holds a red, bit 4 the sweep goes the other way; a byte with another bit set is no frame.
// Then the points his claws gave back (u8), the axe (x, y, z i16 over CM a metre, its yaw u16), the mark
// (x, y, z, its ticks left u8) and the red held (his id u8, x, y, z), each when its bit says so.
import { yawOff, yawOn } from '../boss/orbs';
import type { JarlState } from '../types';

const [AXE, HOMING, MARK, HELD, BACK] = [1, 2, 4, 8, 16];

/** His bytes with nothing out, and those of the axe, of the mark and of the red held. */
export const [SNAP_JARL, SNAP_AXE, SNAP_MARK, SNAP_HELD] = [2, 8, 7, 7];

/** Steps a metre. */
const CM = 100;

/** `n` metres as the wire gives them back: the host keeps the red he holds there, so both sides agree. */
export const toCm = (n: number): number => Math.round(n * CM) / CM;

export const jarlBytes = (j: JarlState | undefined): number =>
  j ? SNAP_JARL + (j.axe ? SNAP_AXE : 0) + (j.mark ? SNAP_MARK : 0) + (j.held ? SNAP_HELD : 0) : 0;

type At = { x: number; y: number; z: number };

const put = (v: DataView, o: number, { x, y, z }: At): void =>
  [x, y, z].forEach((n, k) => v.setInt16(o + 2 * k, Math.round(n * CM)));

const at = (v: DataView, o: number): At => ({
  x: v.getInt16(o) / CM,
  y: v.getInt16(o + 2) / CM,
  z: v.getInt16(o + 4) / CM,
});

/** Writes his bytes at `o`. */
export const writeJarl = (v: DataView, o: number, j: JarlState): void => {
  v.setUint8(
    o,
    (j.axe ? AXE : 0) |
      (j.axe?.back ? HOMING : 0) |
      (j.mark ? MARK : 0) |
      (j.held ? HELD : 0) |
      (j.back ? BACK : 0),
  );
  v.setUint8(o + 1, Math.min(255, j.fed));
  o += SNAP_JARL;
  if (j.axe) {
    put(v, o, j.axe);
    v.setUint16(o + 6, yawOn(j.axe.yaw));
    o += SNAP_AXE;
  }
  if (j.mark) {
    put(v, o, j.mark);
    v.setUint8(o + 6, Math.min(255, j.mark.t));
    o += SNAP_MARK;
  }
  if (j.held) {
    v.setUint8(o, j.held.id);
    put(v, o + 1, j.held);
  }
};

/** His bytes read at `o`, and how many; null for bytes that are none, or cut short. */
export const readJarl = (v: DataView, o: number): [jarl: JarlState, bytes: number] | null => {
  if (o + SNAP_JARL > v.byteLength) {
    return null;
  }
  const f = v.getUint8(o);
  const bytes =
    SNAP_JARL + (f & AXE ? SNAP_AXE : 0) + (f & MARK ? SNAP_MARK : 0) + (f & HELD ? SNAP_HELD : 0);
  if (f >= 2 * BACK || (f & HOMING && !(f & AXE)) || o + bytes > v.byteLength) {
    return null;
  }
  const j: JarlState = { back: !!(f & BACK), fed: v.getUint8(o + 1) };
  let k = o + SNAP_JARL;
  if (f & AXE) {
    j.axe = { ...at(v, k), yaw: yawOff(v.getUint16(k + 6)), back: !!(f & HOMING) };
    k += SNAP_AXE;
  }
  if (f & MARK) {
    j.mark = { ...at(v, k), t: v.getUint8(k + 6) };
    k += SNAP_MARK;
  }
  if (f & HELD) {
    j.held = { id: v.getUint8(k), ...at(v, k + 1) };
  }
  return [j, bytes];
};
