import { NADE } from '../constants/guns';
import { VEHICLE } from '../constants/core';
import { FLAG, KEY } from '../types';
import type { PlayerState, SnapPlayer, Snapshot } from '../types';
import {
  MAX_ROVERS,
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
  clamp16,
  flagBytes,
  toPitch,
  toTurn,
} from './wire';
import { cavesBytes, writeCaves } from './caves';
import { sneakBytes, writeSneak } from './infiltration';
import { revoltBytes, writeRevolt } from './uprising';
import { SNAP_ZONE, writeZone } from './zone';
import { bossBytes, writeBoss } from './boss';
import { assaultBytes, writeAssault } from './assault';

type SnapshotStates = Omit<Snapshot, 'players'> & { players: readonly PlayerState[] };
export function encodeSnapshot(s: Snapshot): ArrayBuffer;
export function encodeSnapshot(
  s: SnapshotStates,
  meta: readonly { ack: number; by: number }[],
): ArrayBuffer;
export function encodeSnapshot(
  s: SnapshotStates,
  meta?: readonly { ack: number; by: number }[],
): ArrayBuffer {
  // A rover past MAX_ROVERS is not sent.
  const rovers = (s.rovers ?? []).slice(0, MAX_ROVERS);
  const mid = SNAP_HEAD + SNAP_PLAYER * s.players.length;
  const end = mid + SNAP_ROVER * rovers.length;
  const balls = s.balls ?? [];
  const tail =
    end +
    SNAP_MATCH +
    s.flags.reduce((n, f) => n + flagBytes(f.state), 0) +
    SNAP_ZONE +
    bossBytes(s.boss) +
    assaultBytes(s.assault);
  const doors = s.doors ?? [];
  const st = s.station;
  const { sneak, revolt, caves } = s;
  const gate = doors.length || st || sneak || revolt || caves ? 1 + Math.ceil(doors.length / 2) : 0;
  const v = new DataView(
    new ArrayBuffer(
      tail +
        (balls.length || gate ? 1 + SNAP_BALL * balls.length : 0) +
        gate +
        (st ? 2 : 0) +
        sneakBytes(sneak) +
        revoltBytes(revolt) +
        cavesBytes(caves),
    ),
  );
  v.setUint8(0, MSG_SNAPSHOT);
  v.setUint16(1, s.tick & 0xffff);
  v.setUint8(3, s.players.length);
  v.setUint8(4, rovers.length);
  s.players.forEach((p, i) => {
    const o = SNAP_HEAD + i * SNAP_PLAYER;
    const ack = meta ? meta[i].ack : (p as SnapPlayer).ack;
    const by = meta ? (p.stun ? meta[i].by : 0) : (p as SnapPlayer).by;
    v.setUint8(o, p.id);
    v.setFloat32(o + 1, p.x);
    v.setFloat32(o + 5, p.y);
    v.setFloat32(o + 9, p.z);
    v.setFloat32(o + 13, p.vx);
    v.setFloat32(o + 17, p.vy);
    v.setFloat32(o + 21, p.vz);
    v.setFloat32(o + 25, p.edge);
    v.setUint16(o + 29, toTurn(p.yaw));
    v.setInt16(o + 31, toPitch(p.pitch));
    v.setUint16(o + 33, ack & 0xffff);
    v.setUint8(
      o + 35,
      (p.mode & 7) | ((p.wall & 7) << 3) | ((p.jumps & 1) << 6) | ((p.dashes & 1) << 7),
    );
    v.setUint8(o + 36, p.t);
    v.setUint8(o + 37, p.dash | (((by >> 2) & 3) << 6));
    v.setUint8(
      o + 38,
      (p.coyote & 7) |
        ((p.buffer & 7) << 3) |
        (p.held & KEY.JUMP ? 64 : 0) |
        (p.held & KEY.DASH ? 128 : 0),
    );
    v.setUint8(o + 39, p.stun | ((by & 3) << 6));
    // Five bits of health: who has more, the caves' chief alone, has the rest of it in his own bytes (chief.ts).
    const hp = Math.min(31, p.hp);
    const gun =
      (hp & 7) |
      ((p.cool & 7) << 3) |
      ((p.ammo < 0 ? NO_GUN : p.ammo) << 6) |
      (p.down << 13) |
      (+!!p.rack << 20) |
      (+!!p.blade << 21) |
      (+!!p.wield << 22) |
      (+!!p.zap << 23);
    v.setUint8(o + 40, gun >> 16);
    v.setUint16(o + 41, gun & 0xffff);
    v.setUint8(o + 43, p.shots);
    v.setUint8(o + 44, p.hits);
    v.setUint8(o + 45, ((p.swing ?? 0) & 63) | (((p.cut ?? 0) & 3) << 6));
    v.setUint8(
      o + 46,
      ((p.lost ?? 0) & 7) |
        (((p.cut ?? 0) & 4) << 1) |
        (p.fried ? 16 : 0) |
        (p.heavy ? 32 : 0) |
        (((p.armor ?? 0) & 3) << 6),
    );
    v.setUint8(
      o + 47,
      p.down
        ? (p.fell ?? 0) | (p.shred ? 128 : 0)
        : (p.wield && !p.swing ? (p.guard ?? 0) : (p.charge ?? 0)) |
            ((p.wield ? +!!p.chain : (p.burst ?? 0)) << 6),
    );
    v.setUint8(o + 48, (p.lock ?? 0) & 255);
    v.setUint8(
      o + 49,
      ((p.foe ?? 0) & 15) |
        ((p.dashes & 2) << 3) |
        ((hp & 8) << 2) |
        ((p.mode & 8) << 3) |
        (p.pressed ? 128 : 0),
    );
    v.setUint8(o + 50, p.pushes ?? 0);
    v.setUint8(
      o + 51,
      ((p.lock ?? 0) >> 8) |
        (Math.min(Math.ceil((p.rise ?? 0) / RISE_STEP), 31) << 1) |
        ((p.exec ?? 0) << 6),
    );
    v.setUint8(o + 52, (p.rail ?? -1) + 1);
    v.setUint8(
      o + 53,
      +!!p.railed |
        (+!!p.inRail << 1) |
        (+!!p.zapping << 2) |
        (+!!p.rifled << 3) |
        (+!!p.inRifle << 4) |
        (+!!p.hot << 5) |
        (p.held & KEY.USE ? 64 : 0) |
        ((p.cool & 8) << 4),
    );
    v.setUint8(o + 54, p.slow ?? 0);
    v.setUint8(
      o + 55,
      (p.mag ?? 0) |
        (((p.armor ?? 0) >> 2) << 4) |
        (p.fury ? 64 : 0) |
        ((p.swing ?? 0) & 64 ? 128 : 0),
    );
    v.setUint8(o + 56, p.cap ?? 0);
    v.setUint8(o + 57, (p.reload ?? 0) | (+!!p.fists << 7));
    v.setUint8(o + 58, (p.rifle ?? -1) + 1);
    v.setUint8(o + 59, p.clip ?? 0);
    v.setUint8(o + 60, p.heat ?? 0);
    v.setUint8(o + 61, ((p.nades ?? 0) << 6) | (p.lob ?? 0));
    v.setUint8(o + 62, ((p.side ?? -1) + 1) | (+!!p.sided << 7));
    v.setUint8(o + 63, p.sideMag ?? 0);
    v.setUint8(o + 64, p.daze ?? 0);
    v.setUint8(o + 65, (p.flak ?? -1) + 1);
    v.setUint8(
      o + 66,
      ((p.shells ?? 0) & 3) |
        (+!!p.flaked << 2) |
        (+!!p.inFlak << 3) |
        (+!!p.laden << 4) |
        (+!!p.rocketed << 5) |
        (+!!p.inRocket << 6) |
        (+!!p.tight << 7),
    );
    v.setUint8(o + 67, p.tow ?? 0);
    [p.biteX, p.biteY, p.biteZ].forEach((c = 0, k) =>
      v.setInt16(o + 68 + 2 * k, clamp16(c * BALL_POS)),
    );
    v.setUint8(o + 74, ((p.rockets ?? -1) + 1) | ((p.tubes ?? 0) << 5));
    v.setUint8(o + 75, (p.loading ?? 0) | ((p.volley ?? 0) << 6));
    v.setUint8(o + 76, p.tuck ?? 0);
    v.setUint8(o + 77, p.draw ?? 0);
    v.setUint8(o + 78, ((p.ram ?? 0) & 63) | (p.bump ? 64 : 0) | ((hp & 16) << 3));
    v.setUint8(o + 79, p.bloom ?? 0);
    v.setUint8(o + 80, p.rest ?? 0);
  });
  rovers.forEach((r, i) => {
    const o = mid + i * SNAP_ROVER;
    ROVER_F.forEach((k, j) => v.setFloat32(o + 4 * j, r[k]));
    v.setUint8(o + 52, r.driver);
    v.setUint8(o + 53, r.rider);
    v.setUint8(o + 54, (r.ship ? 128 : 0) | Math.max(0, Math.min(127, r.hp ?? VEHICLE.HP)));
    v.setUint8(o + 55, Math.min(255, Math.ceil((r.wreck ?? 0) / 4)));
    v.setUint8(o + 56, r.ship ? (r.nades ?? 0) : 0);
  });
  // A capture count, or in king of the hill the seconds held (more than 255 are sent as 255).
  v.setUint8(end, Math.min(255, s.score[0]));
  v.setUint8(end + 1, Math.min(255, s.score[1]));
  v.setUint16(end + 2, (s.clock & 0x7fff) | (s.over ? 0x8000 : 0));
  const packs = s.packs ?? 0;
  v.setUint16(end + 4, Math.floor(packs / 2 ** 32));
  v.setUint32(end + 6, packs % 2 ** 32);
  let o = end + SNAP_MATCH;
  for (const f of s.flags) {
    v.setUint8(o, f.state);
    if (f.state === FLAG.CARRIED) {
      v.setUint8(o + 1, f.by);
    } else if (f.state === FLAG.DROPPED) {
      v.setInt16(o + 1, clamp16(f.x * POS));
      v.setInt16(o + 3, clamp16(f.y * POS));
      v.setInt16(o + 5, clamp16(f.z * POS));
      v.setUint8(o + 7, Math.min(255, f.left));
    }
    o += flagBytes(f.state);
  }
  writeZone(v, o, s.zone);
  o += SNAP_ZONE;
  writeBoss(v, o, s.boss);
  o += bossBytes(s.boss);
  writeAssault(v, o, s.assault);
  o += assaultBytes(s.assault);
  if (balls.length || gate) {
    v.setUint8(o++, balls.length);
  }
  for (const b of balls) {
    v.setUint8(o, b.id);
    v.setUint8(o + 1, (b.by & 63) | (b.smoke ? 64 : 0) | (b.burst ? 128 : 0));
    [b.x, b.y, b.z].forEach((c, k) => v.setInt16(o + 2 + 2 * k, clamp16(c * BALL_POS)));
    v.setUint8(o + 8, Math.round(Math.atan2(-b.dx, -b.dz) * YAW8) & 255);
    v.setInt8(o + 9, Math.round(Math.asin(Math.max(-1, Math.min(1, b.dy))) * PITCH8));
    v.setUint8(
      o + 10,
      b.arc
        ? 128 | b.arc
        : b.power === NADE
          ? (b.missile ? 192 : 64) | Math.min(63, Math.round(b.v!))
          : (b.power ?? 1),
    );
    o += SNAP_BALL;
  }
  if (gate) {
    v.setUint8(o++, doors.length);
    doors.forEach((d, k) => {
      const at = o + (k >> 1);
      v.setUint8(at, v.getUint8(at) | (Math.round(d * 15) << (k & 1 ? 0 : 4)));
    });
  }
  if (st) {
    v.setUint16(
      o + gate - 1,
      (st.phase & 3) |
        ((st.team & 1) << 2) |
        (Math.min(127, st.left) << 3) |
        (((st.team >> 1) & 15) << 10) |
        ((st.used & 3) << 14),
    );
  }
  if (sneak) {
    writeSneak(v, v.byteLength - sneakBytes(sneak), sneak);
  }
  if (revolt) {
    writeRevolt(v, revolt);
  }
  if (caves) {
    writeCaves(v, caves);
  }
  return v.buffer;
}
