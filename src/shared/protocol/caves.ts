// The caves' bytes in a snapshot (caves/, Rules.escape), the frame's last ones, in a room that plays them
// alone: every other game's frame has none and keeps its bytes. The part (3 bits) over the weapons found
// (2 bits) and whether the ship has called him (a bit) and the rock has shut the way behind him (the top bit), the scene that plays plus one (0 for none; over it the third weapon found and, the top bit, there to be found) and its ticks (u16), the packs taken and the ambushes
// over (u32 each, a bit apiece), who is about to drop on him and in how many ticks (u8 each), the ticks since the ship's call (u16), what the eggs of the nest's wall have lost
// (4 bits each, NO_EGG for none), the ticks before each supply is back (u16 each, NO_SUPPLY for none), then CAVES: no other section ends a frame with it at this length (the
// infiltration's count stays under it, protocol/infiltration.ts, and the station's are two bytes). While their chief
// comes at him alone (caves/chief/), a bit beside the part says so and his bytes are before these (chief.ts).
import type { CavesWire } from '../caves/state';
import { PART } from '../caves/types';
import { duelAt, duelBytes, readDuel, writeDuel } from './chief';
import type { Part } from '../caves/types';

/** The eggs the bytes have room for, and the 4 bits of one there is not. */
export const EGGS_MOST = 6;
const NO_EGG = 15;
/** The supplies they have room for (CavesDef.supplies), and what stands for one there is not. */
export const SUPPLIES_MOST = 8;
const NO_SUPPLY = 0xffff;
/** Where the eggs' bytes and the supplies' are, from the section's start. */
const [EGGS, SUPPLIES] = [16, 16 + EGGS_MOST / 2];
export const SNAP_CAVES = SUPPLIES + 2 * SUPPLIES_MOST + 1;
const CAVES = 0xff;
/** In the first byte: the chief's come before. */
const DUEL = 64;
/** And: the rock has come down behind him. */
const FELL = 128;
/** In the scene's byte: the third weapon found (data.ts FOUND), and there to be. */
const [THIRD, OFFERED] = [64, 128];

/** The bytes of Snapshot.caves: 0 in every other game. */
export const cavesBytes = (s: CavesWire | undefined): number =>
  s ? SNAP_CAVES + duelBytes(s.chief) : 0;

/** The bytes of the caves that end the frame `v`, of the `n` left there; 0 when they are none. */
export const cavesAt = (v: DataView, n: number): number => {
  if (n < SNAP_CAVES || v.getUint8(v.byteLength - 1) !== CAVES) {
    return 0;
  }
  const o = v.byteLength - SNAP_CAVES;
  return SNAP_CAVES + (v.getUint8(o) & DUEL ? duelAt(v, o, n - SNAP_CAVES) : 0);
};

/** Writes Snapshot.caves at the frame's end. */
export const writeCaves = (v: DataView, s: CavesWire): void => {
  const o = v.byteLength - SNAP_CAVES;
  v.setUint8(
    o,
    s.part | ((s.found & 3) << 3) | (+s.called << 5) | (s.chief ? DUEL : 0) | (s.fell ? FELL : 0),
  );
  if (s.chief) {
    writeDuel(v, o, s.chief);
  }
  v.setUint8(o + 1, (s.scene + 1) | (s.found & 4 ? THIRD : 0) | (s.offered ? OFFERED : 0));
  v.setUint16(o + 2, s.t);
  v.setUint32(o + 4, s.taken);
  v.setUint32(o + 8, s.done);
  v.setUint8(o + 12, s.diver);
  v.setUint8(o + 13, s.dive);
  v.setUint16(o + 14, s.came);
  for (let k = 0; k < EGGS_MOST; k += 2) {
    v.setUint8(o + EGGS + k / 2, (s.eggs[k] ?? NO_EGG) | ((s.eggs[k + 1] ?? NO_EGG) << 4));
  }
  for (let k = 0; k < SUPPLIES_MOST; k++) {
    v.setUint16(o + SUPPLIES + 2 * k, s.gone[k] ?? NO_SUPPLY);
  }
  v.setUint8(o + SNAP_CAVES - 1, CAVES);
};

/** Snapshot.caves read from the frame's end, null when the bytes there are none. */
export const readCaves = (v: DataView): CavesWire | null => {
  const o = v.byteLength - SNAP_CAVES;
  const head = v.getUint8(o);
  const part = head & 7;
  if (part > PART.ASCENT) {
    return null;
  }
  const chief = head & DUEL ? readDuel(v, o) : undefined;
  if (chief === null) {
    return null;
  }
  const played = v.getUint8(o + 1);
  return {
    part: part as Part,
    found: ((head >> 3) & 3) | (played & THIRD ? 4 : 0),
    called: (head & 32) > 0,
    fell: (head & FELL) > 0,
    offered: (played & OFFERED) > 0,
    scene: (played & (THIRD - 1)) - 1,
    t: v.getUint16(o + 2),
    taken: v.getUint32(o + 4),
    done: v.getUint32(o + 8),
    diver: v.getUint8(o + 12),
    dive: v.getUint8(o + 13),
    came: v.getUint16(o + 14),
    eggs: Array.from(
      { length: EGGS_MOST },
      (_, k) => (v.getUint8(o + EGGS + (k >> 1)) >> (k & 1 ? 4 : 0)) & 15,
    ).filter(n => n !== NO_EGG),
    gone: Array.from({ length: SUPPLIES_MOST }, (_, k) => v.getUint16(o + SUPPLIES + 2 * k)).filter(
      n => n !== NO_SUPPLY,
    ),
    ...(chief && { chief }),
  };
};
