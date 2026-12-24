// The Dictator off the floor (docs/BOSS.md "STORM"): the host moves him by his act instead of the
// physics, smoothly, for nobody predicts him (he is a bot): he sways high, sinks low, falls to his
// knee, and leaps from one of his places to the next.
import { lairOf } from '../../boss';
import {
  FALL_ACCEL,
  FLY,
  FLY_ACCEL,
  HIGH,
  LEAP,
  LOW,
  RISE,
  RISE_SHOCK,
  SWAY,
  SWAY_R,
} from '../../boss/acts';
import { ACT, PHASE } from '../../boss/data';
import type { Throne } from '../../boss/match';
import { toward, turn } from '../../bot/geometry';
import { STEP_H, TICK_HZ } from '../../constants/core';
import { floorAt, norm } from '../../physics';
import { enter } from '../../physics/state';
import type { Vec3 } from '../../nav';
import { MODE } from '../../types';
import type { PlayerState } from '../../types';
import type { Room } from '../../room';
import type { Player } from '../shared';

const DT = 1 / TICK_HZ;
/** Radians a tick he turns to his mark in the air. */
const TURN = 0.06;
/** How near the wished spot he slows down: his speed is that many times the metres left, a second. */
const EASE = 3;
/** The leap down from his throne rises that much over the straight line; into his bunker he passes OVER its hatch. */
const [ARCH, OVER] = [3, 7];
/** Ticks before the end of his leap to his bunker that he is down. */
const LANDED = 6;
/** The share of the leap to his bunker spent over the hall, the rest down the hatch. */
const ACROSS = 0.65;

const smooth = (u: number): number => u * u * (3 - 2 * u);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
];

/** Where the leap from `a` to `b` is at `u` of its time: an arch, or over the bunker then down its hatch. */
export const leapAt = (a: Vec3, b: Vec3, down: boolean, u: number): Vec3 => {
  if (!down) {
    const at = mix(a, b, smooth(u));
    return [at[0], at[1] + ARCH * 4 * u * (1 - u), at[2]];
  }
  const over: Vec3 = [b[0], b[1] + OVER, b[2]];
  if (u >= ACROSS) {
    return mix(over, b, smooth((u - ACROSS) / (1 - ACROSS)));
  }
  // Up before across: clear of the bunker's walls.
  const v = u / ACROSS;
  const [x, , z] = mix(a, over, smooth(v));
  return [x, a[1] + (over[1] - a[1]) * smooth(Math.min(1, v * 1.8)), z];
};

/** The share of his leap done, in a RISE: down to the arena till the shock, to his bunker after it. */
const leapt = (throne: Throne): number =>
  throne.phase === PHASE.BUNKER
    ? Math.min(1, (LEAP - throne.t) / (LEAP - LANDED))
    : Math.min(1, (RISE - throne.t) / (RISE - RISE_SHOCK));

/** Whether his RISE takes him to another place now. */
export const leaping = (throne: Throne): boolean =>
  throne.act === ACT.RISE &&
  (throne.phase === PHASE.SABER || (throne.phase === PHASE.BUNKER && throne.t <= LEAP));

/** Down on the floor at `y`, on his feet. */
const land = (throne: Throne, p: PlayerState, y: number): void => {
  p.y = Math.fround(y);
  [p.vx, p.vy, p.vz, p.ground] = [0, 0, 0, true];
  enter(p, MODE.GROUND);
  throne.air = false;
};

/** Toward `want` at FLY at most, his speed changed by FLY_ACCEL. */
const drift = (p: PlayerState, want: Vec3): void => {
  const d = [want[0] - p.x, want[1] - p.y, want[2] - p.z];
  const far = Math.hypot(...d);
  const v = Math.min(FLY, far * EASE) / (far || 1);
  const dv = [d[0] * v - p.vx, d[1] * v - p.vy, d[2] * v - p.vz];
  const k = Math.min(1, (FLY_ACCEL * DT) / (Math.hypot(...dv) || 1));
  [p.vx, p.vy, p.vz] = [p.vx + dv[0] * k, p.vy + dv[1] * k, p.vz + dv[2] * k];
  [p.x, p.y, p.z] = [p.x + p.vx * DT, p.y + p.vy * DT, p.z + p.vz * DT];
};

/** A step of the Dictator in the air, in place of the physics'; false when he is on the floor. */
export const aloft = (room: Room, p: Player): boolean => {
  const throne = room.ctf.boss;
  const q = p.state;
  if (!throne?.air || throne.boss !== p.info.id || q.down) {
    return false;
  }
  const lair = lairOf(room.mapName, room.world.def);
  const [ax, ay, az] = lair.arena;
  [q.stun, q.daze, q.slow, q.zap, q.bump, q.ev, q.fall] = [0, 0, 0, false, false, 0, 0];
  if (q.mode !== MODE.AIR) {
    enter(q, MODE.AIR);
  }
  q.ground = false;
  if (throne.act === ACT.RISE && throne.leapt) {
    const [x, y, z, yaw] = throne.phase === PHASE.BUNKER ? lair.bunker : lair.arena;
    const u = leapt(throne);
    const at = leapAt(throne.leapt, [x, y, z], throne.phase === PHASE.BUNKER, u);
    [q.vx, q.vy, q.vz] = [at[0] - q.x, at[1] - q.y, at[2] - q.z].map(v => Math.fround(v / DT));
    [q.x, q.y, q.z] = at.map(Math.fround);
    [q.yaw, q.pitch] = [Math.fround(norm(yaw)), 0];
    if (u >= 1) {
      land(throne, q, y);
      throne.leapt = undefined;
    }
  } else {
    const floor = floorAt(room.world, q.x, q.z, q.y + STEP_H);
    const flies = throne.act === ACT.HOVER || throne.act === ACT.CAST || throne.act === ACT.SINK;
    if (flies && throne.phase === PHASE.STORM) {
      const a = (2 * Math.PI * throne.now) / SWAY;
      drift(
        q,
        throne.act === ACT.SINK
          ? [q.x, floor + LOW, q.z]
          : [ax + SWAY_R * Math.cos(a), ay + HIGH, az + SWAY_R * Math.sin(a)],
      );
    } else {
      // Hurt out of the air, he drops to the floor.
      q.vy -= FALL_ACCEL * DT;
      [q.vx, q.vz] = [q.vx * 0.9, q.vz * 0.9];
      [q.x, q.y, q.z] = [q.x + q.vx * DT, q.y + q.vy * DT, q.z + q.vz * DT];
      if (q.y <= floor) {
        land(throne, q, floor);
      }
    }
    const foe = room.players().find(o => o.info.id === throne.foe)?.state;
    if (foe && flies) {
      const off = turn(q.yaw, toward(q.x, q.z, foe.x, foe.z));
      q.yaw = norm(q.yaw + Math.max(-TURN, Math.min(TURN, off)));
    }
    q.pitch = 0;
  }
  [q.x, q.y, q.z] = [Math.fround(q.x), Math.fround(q.y), Math.fround(q.z)];
  [q.vx, q.vy, q.vz] = [Math.fround(q.vx), Math.fround(q.vy), Math.fround(q.vz)];
  room.ctf.moved(q);
  return true;
};
