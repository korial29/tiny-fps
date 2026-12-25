// Kazehime's own bytes in a snapshot (boss/kaze/), at the end of the boss's (protocol/boss.ts), in her phases
// alone. A byte of flags: bits 0-1 the rounds of shrines raised, bit 2 her three shrines told, bit 3 a gust,
// bit 4 the eye, bits 5-6 the updrafts, bit 7 her lane; a byte with the throws' number. Then the shrines (body
// and priest, NOBODY for none, health: u8 each), the gust (yaw u16 of YAW_STEPS a turn, ticks left u8), the
// eye (x, z i16 and radius u16 over CM a metre), each updraft (x, z i16, age in ticks u16), the lane (x, z
// i16, yaw u16, run u16) and each throw (kind in bits 12-15 and age in ticks in 0-11, yaw u16, x, y, z i16).
import { GALE, SHRINE } from '../boss/kaze/data';
import { yawOff, yawOn } from '../boss/orbs';
import type { KazeState } from '../types';

const [SHRINES, GUSTS, EYES, LANES, NOBODY, CM] = [4, 8, 16, 128, 255, 100];

/** Her bytes with nothing out, and those of a shrine, the gust, the eye, an updraft, the lane and a throw. */
export const [SNAP_KAZE, SNAP_SHRINE, SNAP_GUST, SNAP_EYE, SNAP_DRAFT, SNAP_LANE, SNAP_GALE] = [
  2, 3, 3, 6, 6, 8, 10,
];

/** The most updrafts and throws a snapshot carries. */
export const [DRAFTS_MAX, GALES_MAX] = [3, 12];

const shrinesOf = (k: KazeState) => (k.shrines.length === SHRINE.n ? k.shrines : []);

export const kazeBytes = (k: KazeState | undefined): number =>
  k
    ? SNAP_KAZE +
      shrinesOf(k).length * SNAP_SHRINE +
      (k.gust ? SNAP_GUST : 0) +
      (k.eye ? SNAP_EYE : 0) +
      Math.min(DRAFTS_MAX, k.drafts.length) * SNAP_DRAFT +
      (k.lane ? SNAP_LANE : 0) +
      Math.min(GALES_MAX, k.gales.length) * SNAP_GALE
    : 0;

/** Writes her bytes at `o`. */
export const writeKaze = (v: DataView, o: number, k: KazeState): void => {
  const [shrines, drafts] = [shrinesOf(k), k.drafts.slice(0, DRAFTS_MAX)];
  const gales = k.gales.slice(0, GALES_MAX);
  const u8 = (n: number) => v.setUint8(o++, Math.max(0, Math.min(255, n)));
  const u16 = (n: number) => (v.setUint16(o, Math.max(0, Math.min(65535, n))), (o += 2));
  const at = (m: number) => (v.setInt16(o, Math.round(m * CM)), (o += 2));
  u8(
    (k.round & 3) |
      (shrines.length ? SHRINES : 0) |
      (k.gust ? GUSTS : 0) |
      (k.eye ? EYES : 0) |
      (drafts.length << 5) |
      (k.lane ? LANES : 0),
  );
  u8(gales.length);
  for (const { id, priest, hp } of shrines) {
    u8(id < 0 ? NOBODY : id);
    u8(priest < 0 ? NOBODY : priest);
    u8(Math.ceil(hp));
  }
  if (k.gust) {
    u16(yawOn(k.gust.yaw));
    u8(k.gust.t);
  }
  if (k.eye) {
    at(k.eye.x);
    at(k.eye.z);
    u16(Math.round(k.eye.r * CM));
  }
  for (const { x, z, t } of drafts) {
    at(x);
    at(z);
    u16(t);
  }
  if (k.lane) {
    at(k.lane.x);
    at(k.lane.z);
    u16(yawOn(k.lane.yaw));
    u16(Math.round(k.lane.run * CM));
  }
  for (const { kind, t, yaw, x, y, z } of gales) {
    u16((kind << 12) | Math.min(0xfff, t));
    u16(yawOn(yaw));
    [x, y, z].forEach(at);
  }
};

/** Her bytes read at `o`, and how many; null for bytes that are none, or cut short. */
export const readKaze = (v: DataView, o: number): [kaze: KazeState, bytes: number] | null => {
  if (o + SNAP_KAZE > v.byteLength) {
    return null;
  }
  const from = o;
  const u8 = () => v.getUint8(o++);
  const u16 = () => v.getUint16((o += 2) - 2);
  const at = () => v.getInt16((o += 2) - 2) / CM;
  const f = u8();
  const n = u8();
  const m = (f >> 5) & 3;
  const bytes =
    SNAP_KAZE +
    (f & SHRINES ? SHRINE.n * SNAP_SHRINE : 0) +
    (f & GUSTS ? SNAP_GUST : 0) +
    (f & EYES ? SNAP_EYE : 0) +
    m * SNAP_DRAFT +
    (f & LANES ? SNAP_LANE : 0) +
    n * SNAP_GALE;
  if (n > GALES_MAX || from + bytes > v.byteLength) {
    return null;
  }
  const who = (id: number) => (id === NOBODY ? -1 : id);
  // Read in the order they are written.
  const shrines = Array.from({ length: f & SHRINES ? SHRINE.n : 0 }, () => ({
    id: who(u8()),
    priest: who(u8()),
    hp: u8(),
  }));
  const gust = f & GUSTS ? { yaw: yawOff(u16()), t: u8() } : undefined;
  const eye = f & EYES ? { x: at(), z: at(), r: u16() / CM } : undefined;
  const drafts = Array.from({ length: m }, () => ({ x: at(), z: at(), t: u16() }));
  const lane = f & LANES ? { x: at(), z: at(), yaw: yawOff(u16()), run: u16() / CM } : undefined;
  const gales = Array.from({ length: n }, () => {
    const head = u16();
    return { kind: head >> 12, t: head & 0xfff, yaw: yawOff(u16()), x: at(), y: at(), z: at() };
  });
  if (gales.some(g => g.kind > GALE.WHEEL)) {
    return null;
  }
  return [
    {
      round: f & 3,
      shrines,
      gales,
      drafts,
      ...(gust ? { gust } : {}),
      ...(eye ? { eye } : {}),
      ...(lane ? { lane } : {}),
    },
    bytes,
  ];
};
