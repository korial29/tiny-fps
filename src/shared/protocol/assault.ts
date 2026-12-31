// The landing's bytes in a snapshot (assault/), after the Dictator's in every frame, a field of their
// own. One byte, 0 for a room with no landing (every other mode), else bits 0-1 the round (1 or 2, or
// ONLY: the one round of its match),
// bit 2 the attacking team, bit 3 the summit locked, bits 4-7 the bunkers' count (15 at most); then,
// with a landing, as u16: the round's ticks, the summit's ticks held, the first round's ticks to the
// summit (0xffff: none); a byte, bits 0-2 the lanes' count, bits 3-5 the guns', bits 6-7 the
// shells announced; a byte, bits 0-6 the first round's bunkers taken, bit 7 a wave owed; then LANE bytes a lane (assault/lanes.ts): a u16, the tick its barge set out; two bytes, in
// LANE_GRAIN ticks: from its grounding to its backing off, and from the last one's backing off to
// its setting out, 0 for none; BUNKER bytes a bunker: a u16, bit 15 fallen,
// bits 0-14 its ticks held; and GUN bytes a gun, the bunkers' then the nests' (assault/gun.ts
// gunsOf()): its gunner (u8, NOBODY: none); a u16, bit 15 overheated, bits 0-14 its heat; and SHELL bytes a
// shell: its hit's tick as a u16 and its spot x, y, z in centimetres as i16 (issue #964).
import { RUN_TICKS } from '../assault';
import { NONE } from '../assault/data';
import { LANE_GRAIN } from '../assault/lanes';
import type { LaneState } from '../assault/lanes';
import type { AssaultState } from '../types';

/** Snapshot.assault's bytes with no landing: its byte, 0. */
export const SNAP_ASSAULT = 1;

/** The round's bits of a match of one round (AssaultState.only). */
const ONLY = 3;

/** The bytes of a shell: its hit's tick, its spot's x, y and z. */
const SHELL = 8;

/** The bytes after the head byte, before the lists: the clocks, the first round's bunkers, the lists' counts. */
const BODY = 8;

/** The bytes of a lane. */
const LANE = 4;

/** A spot's coordinate in centimetres, as an i16 holds it (±327 m). */
const i16 = (m: number): number => Math.max(-0x8000, Math.min(0x7fff, Math.round(m * 100)));

/** The bytes of a bunker: its ticks held and fallen bit. */
const BUNKER = 2;

/** The bytes of a gun: its gunner, its heat and overheat. */
const GUN = 3;

/** The bytes of Snapshot.assault at a frame's tail. */
export const assaultBytes = (a: AssaultState | undefined): number =>
  SNAP_ASSAULT +
  (a
    ? BODY +
      LANE * Math.min(7, a.lanes.length) +
      BUNKER * Math.min(15, a.bunkers.length) +
      GUN * Math.min(7, a.guns.length) +
      SHELL * Math.min(3, a.shells.length)
    : 0);

const u16 = (n: number): number => Math.max(0, Math.min(0xffff, Math.round(n)));

/** Whole grains of a lane in a byte, 1 at least: 0 is none. */
const grains = (ticks: number): number =>
  Math.max(1, Math.min(255, Math.round(ticks / LANE_GRAIN)));

const writeLane = (v: DataView, o: number, l: LaneState): void => {
  v.setUint16(o, u16(l.start));
  v.setUint8(o + 2, l.off ? grains(l.off - l.start - RUN_TICKS) : 0);
  // The last one may back off as this one sets out: a grain more. One gone longer than a byte tells is out of sight: none.
  const gone = l.start - l.was + LANE_GRAIN;
  v.setUint8(o + 3, l.was && gone <= 255 * LANE_GRAIN ? grains(gone) : 0);
};

const readLane = (v: DataView, o: number): LaneState => {
  const start = v.getUint16(o);
  const [off, was] = [v.getUint8(o + 2), v.getUint8(o + 3)];
  return {
    start,
    off: off && start + RUN_TICKS + off * LANE_GRAIN,
    was: was && start - (was - 1) * LANE_GRAIN,
  };
};

/** Writes Snapshot.assault at `o`. */
export const writeAssault = (v: DataView, o: number, a: AssaultState | undefined): void => {
  if (!a) {
    v.setUint8(o, 0);
    return;
  }
  const bunkers = a.bunkers.slice(0, 15);
  v.setUint8(
    o,
    (a.only ? ONLY : a.round & 3) |
      ((a.attack & 1) << 2) |
      (a.locked ? 8 : 0) |
      (bunkers.length << 4),
  );
  v.setUint16(o + 1, u16(a.t));
  v.setUint16(o + 3, u16(a.summit));
  v.setUint16(o + 5, a.first === NONE ? 0xffff : u16(a.first));
  v.setUint8(o + 7, Math.min(127, a.firstFell) | (a.owed ? 0x80 : 0));
  const lanes = a.lanes.slice(0, 7);
  const guns = a.guns.slice(0, 7);
  const shells = a.shells.slice(0, 3);
  v.setUint8(o + BODY, lanes.length | (guns.length << 3) | (shells.length << 6));
  lanes.forEach((l, k) => writeLane(v, o + 1 + BODY + LANE * k, l));
  const from = o + 1 + BODY + LANE * lanes.length;
  bunkers.forEach((b, k) => {
    const at = from + BUNKER * k;
    v.setUint16(at, Math.min(0x7fff, b.held) | (b.fallen ? 0x8000 : 0));
  });
  guns.forEach((g, k) => {
    const at = from + BUNKER * bunkers.length + GUN * k;
    v.setUint8(at, g.gunner & 255);
    v.setUint16(at + 1, Math.min(0x7fff, g.heat) | (g.hot ? 0x8000 : 0));
  });
  shells.forEach((s, k) => {
    const at = from + BUNKER * bunkers.length + GUN * guns.length + SHELL * k;
    v.setUint16(at, u16(s.hit));
    v.setInt16(at + 2, i16(s.x));
    v.setInt16(at + 4, i16(s.y));
    v.setInt16(at + 6, i16(s.z));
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
  if (!(b & 3) || o + SNAP_ASSAULT + BODY > v.byteLength) {
    return null;
  }
  const counts = v.getUint8(o + BODY);
  const [lanes, guns, shells] = [counts & 7, (counts >> 3) & 7, counts >> 6];
  const from = o + 1 + BODY + LANE * lanes;
  const armed = from + BUNKER * n;
  const falling = armed + GUN * guns;
  const bytes = falling + SHELL * shells - o;
  if (o + bytes > v.byteLength) {
    return null;
  }
  const first = v.getUint16(o + 5);
  return [
    {
      ...((b & 3) === ONLY ? { round: 1, only: true as const } : { round: b & 3 }),
      attack: (b >> 2) & 1,
      t: v.getUint16(o + 1),
      bunkers: Array.from({ length: n }, (_, k) => {
        const w = v.getUint16(from + BUNKER * k);
        return { held: w & 0x7fff, fallen: (w & 0x8000) !== 0 };
      }),
      guns: Array.from({ length: guns }, (_, k) => {
        const h = v.getUint16(armed + GUN * k + 1);
        return {
          gunner: v.getUint8(armed + GUN * k),
          heat: h & 0x7fff,
          hot: (h & 0x8000) !== 0,
        };
      }),
      lanes: Array.from({ length: lanes }, (_, k) => readLane(v, o + 1 + BODY + LANE * k)),
      locked: (b & 8) !== 0,
      summit: v.getUint16(o + 3),
      first: first === 0xffff ? NONE : first,
      firstFell: v.getUint8(o + 7) & 0x7f,
      owed: (v.getUint8(o + 7) & 0x80) !== 0,
      shells: Array.from({ length: shells }, (_, k) => {
        const at = falling + SHELL * k;
        return {
          x: v.getInt16(at + 2) / 100,
          y: v.getInt16(at + 4) / 100,
          z: v.getInt16(at + 6) / 100,
          hit: v.getUint16(at),
        };
      }),
    },
    bytes,
  ];
};
