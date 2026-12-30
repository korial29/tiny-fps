// The bytes of the guards' chief in the caves' section (caves/chief/, CavesWire.chief), before the caves' own: each ring and
// each crescent (its place, three i16 of centimetres, its ticks; a crescent's bearing, u16, and whether it was sent back),
// then his health and what he had (u8: more than a player's five bits, protocol/encode.ts), his special and whether he is
// under half with the counts of both, its ticks (u8).
import { yawOff, yawOn } from '../boss/orbs';
import { SPECIAL } from '../caves/chief/data';
import type { Duel } from '../caves/chief/state';
import type { Ring } from '../types';

const [HEAD, RING, BLADE] = [5, 7, 10];
/** The most of each at once. */
const MOST = 3;

const bytesOf = (rings: number, blades: number): number => HEAD + RING * rings + BLADE * blades;

/** The bytes of CavesWire.chief: 0 without. */
export const duelBytes = (d: Duel | undefined): number =>
  d ? bytesOf(Math.min(MOST, d.rings.length), Math.min(MOST, d.blades.length)) : 0;

/** Those that end at `o`, of the `n` left there: as many as they say; more than any frame has when there is not the room, which refuses it. */
export const duelAt = (v: DataView, o: number, n: number): number => {
  if (n < HEAD) {
    return Infinity;
  }
  const counts = v.getUint8(o - 2);
  const all = bytesOf(counts & 3, (counts >> 2) & 3);
  return n < all ? Infinity : all;
};

const put = (v: DataView, o: number, r: Ring): void => {
  [r.x, r.y, r.z].forEach((c, i) => v.setInt16(o + 2 * i, Math.round(c * 100)));
  v.setUint8(o + 6, Math.min(255, r.t));
};
const take = (v: DataView, o: number): Ring => {
  const [x, y, z] = [0, 2, 4].map(i => v.getInt16(o + i) / 100);
  return { x, y, z, t: v.getUint8(o + 6) };
};

/** Writes them so that they end at `end`. */
export const writeDuel = (v: DataView, end: number, d: Duel): void => {
  let o = end - duelBytes(d);
  const [rings, blades] = [d.rings.slice(-MOST), d.blades.slice(-MOST)];
  for (const r of rings) {
    put(v, o, r);
    o += RING;
  }
  for (const b of blades) {
    put(v, o, b);
    v.setUint16(o + 7, yawOn(b.yaw));
    v.setUint8(o + 9, +b.back);
    o += BLADE;
  }
  v.setUint8(o, Math.max(0, Math.min(255, Math.ceil(d.hp))));
  v.setUint8(o + 1, d.of);
  v.setUint8(o + 2, d.act | (+d.low << 2));
  v.setUint8(o + 3, rings.length | (blades.length << 2));
  v.setUint8(o + 4, Math.min(255, d.t));
};

/** Read back from those that end at `end`; null when they are none. */
export const readDuel = (v: DataView, end: number): Duel | null => {
  const head = end - HEAD;
  if (head < 0) {
    return null;
  }
  const [act, counts] = [v.getUint8(head + 2), v.getUint8(head + 3)];
  if ((act & 3) > SPECIAL.WHIRL || act > 7 || counts > 15) {
    return null;
  }
  const [n, m] = [counts & 3, counts >> 2];
  const o = end - bytesOf(n, m);
  if (o < 0) {
    return null;
  }
  return {
    ...{ hp: v.getUint8(head), of: v.getUint8(head + 1), t: v.getUint8(head + 4) },
    ...{ act: act & 3, low: act > 3 },
    rings: Array.from({ length: n }, (_, k) => take(v, o + k * RING)),
    blades: Array.from({ length: m }, (_, k) => {
      const at = o + n * RING + k * BLADE;
      return { ...take(v, at), yaw: yawOff(v.getUint16(at + 7)), back: v.getUint8(at + 9) === 1 };
    }),
  };
};
