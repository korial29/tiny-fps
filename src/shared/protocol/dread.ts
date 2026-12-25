// The Dreadnought's own bytes in a snapshot (boss/dread/), at the end of the boss's (protocol/boss.ts), in
// its phases alone. A byte of flags: bits 0-1 its heat, bit 2 two beams, bits 3-4 its rings, bit 5 a hit
// told; a byte with another bit set is no frame. Its line (u16, YAW_STEPS a turn), the arc it still turns by
// (i16, ARC_STEPS a radian); then each ring (x, y, z i16 over CM a metre, its age in ticks u8) and the last
// hit (its count, who, its PLATE: u8 each; its bearing u16).
import { PLATE } from '../boss/dread/data';
import { yawOff, yawOn } from '../boss/orbs';
import type { DreadState } from '../types';

const [TWIN, HIT, HIGH] = [4, 32, 64];

/** Its bytes with nothing out, and those of each ring and of the hit. */
export const [SNAP_DREAD, SNAP_RING, SNAP_HIT] = [5, 7, 5];

/** The most rings a snapshot carries. */
export const RINGS_MAX = 3;

/** Steps a metre, and a radian of its arc (a whole turn fits). */
const [CM, ARC_STEPS] = [100, 5000];

const count = (d: DreadState): number => Math.min(RINGS_MAX, d.rings.length);

export const dreadBytes = (d: DreadState | undefined): number =>
  d ? SNAP_DREAD + count(d) * SNAP_RING + (d.hit ? SNAP_HIT : 0) : 0;

/** Writes its bytes at `o`. */
export const writeDread = (v: DataView, o: number, d: DreadState): void => {
  const n = count(d);
  v.setUint8(o, (d.heat & 3) | (d.twin ? TWIN : 0) | (n << 3) | (d.hit ? HIT : 0));
  v.setUint16(o + 1, yawOn(d.line));
  v.setInt16(o + 3, Math.round(d.arc * ARC_STEPS));
  o += SNAP_DREAD;
  for (const { x, y, z, t } of d.rings.slice(0, n)) {
    [x, y, z].forEach((m, k) => v.setInt16(o + 2 * k, Math.round(m * CM)));
    v.setUint8(o + 6, Math.min(255, t));
    o += SNAP_RING;
  }
  if (d.hit) {
    [d.hit.n, d.hit.by, d.hit.plate].forEach((b, k) => v.setUint8(o + k, b));
    v.setUint16(o + 3, yawOn(d.hit.yaw));
  }
};

/** Its bytes read at `o`, and how many; null for bytes that are none, or cut short. */
export const readDread = (v: DataView, o: number): [dread: DreadState, bytes: number] | null => {
  if (o + SNAP_DREAD > v.byteLength) {
    return null;
  }
  const f = v.getUint8(o);
  const n = (f >> 3) & 3;
  const bytes = SNAP_DREAD + n * SNAP_RING + (f & HIT ? SNAP_HIT : 0);
  if (f >= HIGH || o + bytes > v.byteLength) {
    return null;
  }
  const d: DreadState = {
    heat: f & 3,
    line: yawOff(v.getUint16(o + 1)),
    arc: v.getInt16(o + 3) / ARC_STEPS,
    twin: !!(f & TWIN),
    rings: Array.from({ length: n }, (_, k) => {
      const at = o + SNAP_DREAD + k * SNAP_RING;
      return {
        x: v.getInt16(at) / CM,
        y: v.getInt16(at + 2) / CM,
        z: v.getInt16(at + 4) / CM,
        t: v.getUint8(at + 6),
      };
    }),
  };
  if (f & HIT) {
    const at = o + SNAP_DREAD + n * SNAP_RING;
    const [k, by, plate] = [v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2)];
    if (plate > PLATE.BARE) {
      return null;
    }
    d.hit = { n: k, by, plate, yaw: yawOff(v.getUint16(at + 3)) };
  }
  return [d, bytes];
};
