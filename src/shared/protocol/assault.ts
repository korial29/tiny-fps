// The landing's bytes in a snapshot (assault/), after the Dictator's in every frame, a field of their
// own. One byte, 0 for a room with no landing (every other mode), else bits 0-1 the round (1 or 2),
// bit 2 the attacking team, bit 3 the summit locked, bits 4-7 the bunkers' count (15 at most); then,
// with a landing, as u16: the round's ticks, the summit's ticks held, the first round's ticks to the
// summit (0xffff: none); a byte, the first round's bunkers taken; and BUNKER bytes a bunker: a u16,
// bit 15 fallen, bits 0-14 its ticks held; its gun's gunner (u8, NOBODY: none); a u16, bit 15 its gun
// overheated, bits 0-14 its heat (assault/gun.ts).
import { NONE } from '../assault/data';
import type { AssaultState } from '../types';

/** Snapshot.assault's bytes with no landing: its byte, 0. */
export const SNAP_ASSAULT = 1;

/** The bytes after the head byte, but the bunkers': the clocks and the first round's bunkers. */
const BODY = 7;

/** The bytes of a bunker: its ticks held and fallen bit, its gunner, its gun's heat and overheat. */
const BUNKER = 5;

/** The bytes of Snapshot.assault at a frame's tail. */
export const assaultBytes = (a: AssaultState | undefined): number =>
  SNAP_ASSAULT + (a ? BODY + BUNKER * Math.min(15, a.bunkers.length) : 0);

const u16 = (n: number): number => Math.max(0, Math.min(0xffff, Math.round(n)));

/** Writes Snapshot.assault at `o`. */
export const writeAssault = (v: DataView, o: number, a: AssaultState | undefined): void => {
  if (!a) {
    v.setUint8(o, 0);
    return;
  }
  const bunkers = a.bunkers.slice(0, 15);
  v.setUint8(o, (a.round & 3) | ((a.attack & 1) << 2) | (a.locked ? 8 : 0) | (bunkers.length << 4));
  v.setUint16(o + 1, u16(a.t));
  v.setUint16(o + 3, u16(a.summit));
  v.setUint16(o + 5, a.first === NONE ? 0xffff : u16(a.first));
  v.setUint8(o + 7, Math.min(255, a.firstFell));
  bunkers.forEach((b, k) => {
    const at = o + 1 + BODY + BUNKER * k;
    v.setUint16(at, Math.min(0x7fff, b.held) | (b.fallen ? 0x8000 : 0));
    v.setUint8(at + 2, b.gunner & 255);
    v.setUint16(at + 3, Math.min(0x7fff, b.heat) | (b.hot ? 0x8000 : 0));
  });
};

/**
 * Snapshot.assault read at `o` and its bytes: undefined for no landing, null for bytes that are none
 * (a round 0 with other bits set, or a frame cut short).
 */
export const readAssault = (
  v: DataView,
  o: number,
): [assault: AssaultState | undefined, bytes: number] | null => {
  if (o >= v.byteLength) {
    return null;
  }
  const b = v.getUint8(o);
  if (b === 0) {
    return [undefined, SNAP_ASSAULT];
  }
  const n = b >> 4;
  const bytes = SNAP_ASSAULT + BODY + BUNKER * n;
  if (!(b & 3) || o + bytes > v.byteLength) {
    return null;
  }
  const first = v.getUint16(o + 5);
  return [
    {
      round: b & 3,
      attack: (b >> 2) & 1,
      t: v.getUint16(o + 1),
      bunkers: Array.from({ length: n }, (_, k) => {
        const at = o + 1 + BODY + BUNKER * k;
        const [w, h] = [v.getUint16(at), v.getUint16(at + 3)];
        return {
          held: w & 0x7fff,
          fallen: (w & 0x8000) !== 0,
          gunner: v.getUint8(at + 2),
          heat: h & 0x7fff,
          hot: (h & 0x8000) !== 0,
        };
      }),
      locked: (b & 8) !== 0,
      summit: v.getUint16(o + 3),
      first: first === 0xffff ? NONE : first,
      firstFell: v.getUint8(o + 7),
    },
    bytes,
  ];
};
