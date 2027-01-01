import { NADE } from '../constants/guns';
import { FLAG, KEY, MODE } from '../types';
import type { Ball, FlagState, Rover, Snapshot } from '../types';
import {
  MSG_SNAPSHOT,
  SNAP_BALL,
  SNAP_HEAD,
  SNAP_MATCH,
  SNAP_PLAYER,
  RISE_STEP,
  SNAP_ROVER,
} from './constants';
import {
  BALL_POS,
  NO_GUN,
  PITCH8,
  POS,
  ROVER_F,
  YAW8,
  flagBytes,
  fromPitch,
  fromTurn,
} from './wire';
import { cavesAt, readCaves } from './caves';
import { readSneak, sneakAt } from './infiltration';
import { readRevolt, revoltAt } from './uprising';
import { SNAP_ZONE, readZone } from './zone';
import { readBoss } from './boss';
import { readAssault } from './assault';

/** Null on anything that is not a well-formed snapshot frame. */
export const decodeSnapshot = (buf: ArrayBuffer): Snapshot | null => {
  if (buf.byteLength < SNAP_HEAD) {
    return null;
  }
  const v = new DataView(buf);
  const count = v.getUint8(3);
  const mid = SNAP_HEAD + SNAP_PLAYER * count;
  const end = mid + SNAP_ROVER * v.getUint8(4);
  if (v.getUint8(0) !== MSG_SNAPSHOT || buf.byteLength < end + SNAP_MATCH + 2) {
    return null;
  }
  const players = [];
  for (let i = 0; i < count; i++) {
    const o = SNAP_HEAD + i * SNAP_PLAYER;
    const mode = v.getUint8(o + 35);
    const timers = v.getUint8(o + 38);
    const [dash, stun] = [v.getUint8(o + 37), v.getUint8(o + 39)];
    const m = (mode & 7) | ((v.getUint8(o + 49) >> 3) & 8);
    const gun = (v.getUint8(o + 40) << 16) | v.getUint16(o + 41);
    /** The katana in hand, no cut under way: the charge's byte is his guard. */
    const resting = !!((gun >> 22) & 1) && !(v.getUint8(o + 45) & 63);
    players.push({
      id: v.getUint8(o),
      x: v.getFloat32(o + 1),
      y: v.getFloat32(o + 5),
      z: v.getFloat32(o + 9),
      vx: v.getFloat32(o + 13),
      vy: v.getFloat32(o + 17),
      vz: v.getFloat32(o + 21),
      edge: v.getFloat32(o + 25),
      yaw: fromTurn(v.getUint16(o + 29)),
      pitch: fromPitch(v.getInt16(o + 31)),
      ack: v.getUint16(o + 33),
      ground:
        m === MODE.GROUND ||
        m === MODE.SLIDE ||
        m === MODE.CROUCH ||
        m === MODE.ROLL ||
        m === MODE.HARD,
      mode: m,
      wall: (mode >> 3) & 7,
      jumps: (mode >> 6) & 1,
      dashes: (mode >> 7) | ((v.getUint8(o + 49) >> 3) & 2),
      t: v.getUint8(o + 36),
      dash: dash & 63,
      stun: stun & 63,
      by: ((dash >> 6) << 2) | (stun >> 6),
      coyote: timers & 7,
      buffer: (timers >> 3) & 7,
      held:
        (timers & 64 ? KEY.JUMP : 0) |
        (timers & 128 ? KEY.DASH : 0) |
        (v.getUint8(o + 53) & 64 ? KEY.USE : 0),
      ev: 0,
      fall: 0,
      hp: (gun & 7) | ((v.getUint8(o + 49) >> 2) & 8) | ((v.getUint8(o + 78) >> 3) & 16),
      armor: (v.getUint8(o + 46) >> 6) | (((v.getUint8(o + 55) >> 4) & 3) << 2),
      // Whether a double damage runs: its ticks are the host's.
      fury: (v.getUint8(o + 55) >> 6) & 1,
      cool: ((gun >> 3) & 7) | ((v.getUint8(o + 53) >> 4) & 8),
      ammo: ((gun >> 6) & 127) === NO_GUN ? -1 : (gun >> 6) & 127,
      down: (gun >> 13) & 127,
      rack: ((gun >> 20) & 1) === 1,
      shots: v.getUint8(o + 43),
      hits: v.getUint8(o + 44),
      blade: ((gun >> 21) & 1) === 1,
      wield: ((gun >> 22) & 1) === 1,
      zap: ((gun >> 23) & 1) === 1,
      swing: (v.getUint8(o + 45) & 63) | ((v.getUint8(o + 55) >> 1) & 64),
      cut: (v.getUint8(o + 45) >> 6) | ((v.getUint8(o + 46) >> 1) & 4),
      lost: v.getUint8(o + 46) & 7,
      // While he is down the charge's byte carries his fall: he holds no weapon then.
      // With the katana in hand and no cut under way it is the guard.
      charge: (gun >> 13) & 127 || resting ? 0 : v.getUint8(o + 47) & 63,
      guard: !((gun >> 13) & 127) && resting ? v.getUint8(o + 47) & 63 : 0,
      burst: (gun >> 13) & 127 || (gun >> 22) & 1 ? 0 : v.getUint8(o + 47) >> 6,
      chain: !((gun >> 13) & 127) && ((gun >> 22) & 1) === 1 && v.getUint8(o + 47) >> 6 === 1,
      fell: (gun >> 13) & 127 ? v.getUint8(o + 47) & 127 : 0,
      shred: (gun >> 13) & 127 ? v.getUint8(o + 47) >= 128 : false,
      lock: v.getUint8(o + 48) | ((v.getUint8(o + 51) & 1) << 8),
      foe: v.getUint8(o + 49) & 15,
      pressed: v.getUint8(o + 49) > 127,
      pushes: v.getUint8(o + 50),
      exec: v.getUint8(o + 51) >> 6,
      rise: ((v.getUint8(o + 51) >> 1) & 31) * RISE_STEP,
      rail: v.getUint8(o + 52) - 1,
      railed: (v.getUint8(o + 53) & 1) > 0,
      inRail: (v.getUint8(o + 53) & 2) > 0,
      zapping: (v.getUint8(o + 53) & 4) > 0,
      fried: (v.getUint8(o + 46) & 16) > 0,
      heavy: (v.getUint8(o + 46) & 32) > 0,
      slow: v.getUint8(o + 54),
      mag: v.getUint8(o + 55) & 15,
      cap: v.getUint8(o + 56),
      reload: v.getUint8(o + 57) & 127,
      fists: !!(v.getUint8(o + 57) & 128),
      rifle: v.getUint8(o + 58) - 1,
      clip: v.getUint8(o + 59),
      rifled: (v.getUint8(o + 53) & 8) > 0,
      inRifle: (v.getUint8(o + 53) & 16) > 0,
      hot: (v.getUint8(o + 53) & 32) > 0,
      heat: v.getUint8(o + 60),
      nades: v.getUint8(o + 61) >> 6,
      lob: v.getUint8(o + 61) & 63,
      side: (v.getUint8(o + 62) & 127) - 1,
      sideMag: v.getUint8(o + 63),
      daze: v.getUint8(o + 64),
      flak: v.getUint8(o + 65) - 1,
      shells: v.getUint8(o + 66) & 3,
      flaked: (v.getUint8(o + 66) & 4) > 0,
      inFlak: (v.getUint8(o + 66) & 8) > 0,
      sided: v.getUint8(o + 62) > 127,
      laden: (v.getUint8(o + 66) & 16) > 0,
      tow: v.getUint8(o + 67),
      biteX: v.getInt16(o + 68) / BALL_POS,
      biteY: v.getInt16(o + 70) / BALL_POS,
      biteZ: v.getInt16(o + 72) / BALL_POS,
      rocketed: (v.getUint8(o + 66) & 32) > 0,
      inRocket: (v.getUint8(o + 66) & 64) > 0,
      tight: v.getUint8(o + 66) > 127,
      rockets: (v.getUint8(o + 74) & 31) - 1,
      tubes: v.getUint8(o + 74) >> 5,
      loading: v.getUint8(o + 75) & 63,
      volley: v.getUint8(o + 75) >> 6,
      tuck: v.getUint8(o + 76),
      draw: v.getUint8(o + 77),
      ram: v.getUint8(o + 78) & 63,
      bump: (v.getUint8(o + 78) & 64) > 0,
      bloom: v.getUint8(o + 79),
      rest: v.getUint8(o + 80),
    });
  }
  const rovers: Rover[] = [];
  for (let o = mid; o < end; o += SNAP_ROVER) {
    const r = { driver: v.getUint8(o + 52), rider: v.getUint8(o + 53) } as Rover;
    ROVER_F.forEach((k, j) => (r[k] = v.getFloat32(o + 4 * j)));
    const kind = v.getUint8(o + 54);
    Object.assign(r, { hp: kind & 127, wreck: v.getUint8(o + 55) * 4 });
    if (kind & 128) {
      Object.assign(r, { ship: true, nades: v.getUint8(o + 56) });
    }
    rovers.push(r);
  }
  const clock = v.getUint16(end + 2);
  let o = end + SNAP_MATCH;
  const flags: FlagState[] = [];
  for (let k = 0; k < 2; k++) {
    const state = o < buf.byteLength ? v.getUint8(o) : -1;
    if (state < 0 || state > FLAG.DROPPED || o + flagBytes(state) > buf.byteLength) {
      return null;
    }
    const f: FlagState = { state, by: 0, x: 0, y: 0, z: 0, left: 0 };
    if (state === FLAG.CARRIED) {
      f.by = v.getUint8(o + 1);
    } else if (state === FLAG.DROPPED) {
      [f.x, f.y, f.z] = [1, 3, 5].map(d => v.getInt16(o + d) / POS);
      f.left = v.getUint8(o + 7);
    }
    flags.push(f);
    o += flagBytes(state);
  }
  const zone = o + SNAP_ZONE <= buf.byteLength ? readZone(v, o) : null;
  if (zone === null) {
    return null;
  }
  o += SNAP_ZONE;
  const boss = readBoss(v, o);
  if (boss === null) {
    return null;
  }
  o += boss[1];
  const assault = readAssault(v, o);
  if (assault === null) {
    return null;
  }
  o += assault[1];
  // A count of 0 is only written before the doors: alone, a zero byte there is padding.
  const some = o < buf.byteLength;
  const n = some ? v.getUint8(o++) : 0;
  const gate = o + n * SNAP_BALL;
  const ports = gate < buf.byteLength ? v.getUint8(gate) : 0;
  // After the doors, two bytes more are the station's; no door and no station is no doors' section.
  const at = gate + (gate < buf.byteLength ? 1 + Math.ceil(ports / 2) : 0);
  // The infiltration's, the uprising's or the caves' come last, after the station's if any (infiltration.ts, uprising.ts, caves.ts).
  const rest = buf.byteLength - at;
  const cave = cavesAt(v, rest);
  const risen = cave ? 0 : revoltAt(v, rest);
  const sneaks = cave || risen ? 0 : sneakAt(v, rest);
  const last = cave + risen + sneaks;
  const st = rest - last === 2;
  const caves = cave ? readCaves(v) : undefined;
  const sneak = sneaks ? readSneak(v, at + (st ? 2 : 0)) : undefined;
  if (
    sneak === null ||
    caves === null ||
    (rest !== last && !st) ||
    (!ports && !st && !last && (at > gate || (some && !n)))
  ) {
    return null;
  }
  const doors = Array.from(
    { length: ports },
    (_, k) => ((v.getUint8(gate + 1 + (k >> 1)) >> (k & 1 ? 0 : 4)) & 15) / 15,
  );
  const balls: Ball[] = [];
  for (let k = 0; k < n; k++, o += SNAP_BALL) {
    const [yaw, pitch] = [v.getUint8(o + 8) / YAW8, v.getInt8(o + 9) / PITCH8];
    balls.push({
      id: v.getUint8(o),
      by: v.getUint8(o + 1) & 63,
      x: v.getInt16(o + 2) / BALL_POS,
      y: v.getInt16(o + 4) / BALL_POS,
      z: v.getInt16(o + 6) / BALL_POS,
      dx: -Math.sin(yaw) * Math.cos(pitch),
      dy: Math.sin(pitch),
      dz: -Math.cos(yaw) * Math.cos(pitch),
      burst: v.getUint8(o + 1) > 127,
      ...(v.getUint8(o + 1) & 64 ? { smoke: true } : {}),
      ...(v.getUint8(o + 10) > 191
        ? { power: NADE, v: v.getUint8(o + 10) & 63, missile: true }
        : v.getUint8(o + 10) > 127
          ? { power: 1, arc: v.getUint8(o + 10) & 127 }
          : v.getUint8(o + 10) > 63
            ? { power: NADE, v: v.getUint8(o + 10) & 63 }
            : {
                power: v.getUint8(o + 10),
                ...(v.getUint8(o + 10) === 10 ? { returning: true } : {}),
              }),
    });
  }
  return {
    tick: v.getUint16(1),
    players,
    score: [v.getUint8(end), v.getUint8(end + 1)],
    clock: clock & 0x7fff,
    over: (clock & 0x8000) !== 0,
    flags: flags as Snapshot['flags'],
    packs: v.getUint16(end + 4) * 2 ** 32 + v.getUint32(end + 6),
    ...(n ? { balls } : {}),
    ...(rovers.length ? { rovers } : {}),
    ...(ports ? { doors } : {}),
    ...(zone === undefined ? {} : { zone }),
    ...(boss[0] ? { boss: boss[0] } : {}),
    ...(assault[0] ? { assault: assault[0] } : {}),
    ...(sneak ? { sneak } : {}),
    ...(risen ? { revolt: readRevolt(v) } : {}),
    ...(caves ? { caves } : {}),
    ...(st && {
      station: {
        phase: v.getUint16(at) & 3,
        team: ((v.getUint16(at) >> 2) & 1) | (((v.getUint16(at) >> 10) & 15) << 1),
        left: (v.getUint16(at) >> 3) & 127,
        used: v.getUint16(at) >> 14,
      },
    }),
  };
};
