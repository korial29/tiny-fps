// A boss off the floor: the Jarl in his leap (jarl/leap.ts), the Dictator (docs/BOSS.md "STORM", "SHELL"): the host moves him by his act instead
// of the physics, smoothly, for nobody predicts him (he is a bot): he sways high, sinks low, falls to
// his knee, comes down from his throne, and floats still in his shell.
import { lairOf } from '../../boss';
import {
  FALL_ACCEL,
  FLOAT,
  FLY,
  FLY_ACCEL,
  GLIDE,
  HIGH,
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
import { soar } from './jarl/leap';

const DT = 1 / TICK_HZ;
/** Radians a tick he turns to his mark in the air. */
const TURN = 0.06;
/** How near the wished spot he slows down: his speed is that many times the metres left, a second. */
const EASE = 3;
/** His way down from his throne rises that much over the straight line. */
const ARCH = 3;

const smooth = (u: number): number => u * u * (3 - 2 * u);
const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
];

/** Whether his RISE takes him to another place now: down to the arena, or, once up from his knee, to its middle into his shell. */
export const gliding = (throne: Throne): boolean =>
  throne.act === ACT.RISE &&
  (throne.phase === PHASE.SABER ||
    (throne.phase === PHASE.SHELL && throne.t <= GLIDE + RISE_SHOCK));

/** The share of that way done: there as the shock leaves. */
const glided = (throne: Throne): number => {
  const all = throne.phase === PHASE.SHELL ? GLIDE : RISE - RISE_SHOCK;
  return Math.max(0, Math.min(1, (all + RISE_SHOCK - throne.t) / all));
};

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
  const lair = lairOf(room.mapName, room.world.def, throne.kind);
  const [ax, ay, az] = lair.arena;
  [q.stun, q.daze, q.slow, q.zap, q.bump, q.ev, q.fall] = [0, 0, 0, false, false, 0, 0];
  if (q.mode !== MODE.AIR) {
    enter(q, MODE.AIR);
  }
  q.ground = false;
  const shelled = throne.phase === PHASE.SHELL && throne.act !== ACT.BROKEN;
  if (throne.act === ACT.RISE && throne.leapt) {
    const u = glided(throne);
    const [x, y, z] = mix(throne.leapt, [ax, ay + (shelled ? FLOAT : 0), az], smooth(u));
    const at = [x, y + (shelled ? 0 : ARCH * 4 * u * (1 - u)), z];
    [q.vx, q.vy, q.vz] = [at[0] - q.x, at[1] - q.y, at[2] - q.z].map(v => Math.fround(v / DT));
    [q.x, q.y, q.z] = at.map(Math.fround);
    if (!shelled) {
      q.yaw = Math.fround(norm(lair.arena[3]));
    }
    q.pitch = 0;
    if (u >= 1) {
      throne.leapt = undefined;
      if (!shelled) {
        land(throne, q, ay);
      }
    }
  } else if (throne.act === ACT.LEAP) {
    // The act's last tick comes before the step: he is on his mark one step early, never short of it.
    const to = soar(throne, throne.t - 1) ?? [q.x, q.y, q.z];
    [q.vx, q.vy, q.vz] = [to[0] - q.x, to[1] - q.y, to[2] - q.z].map(v => v / DT);
    [q.x, q.y, q.z] = to;
    [q.yaw, q.pitch] = [norm(throne.aim), 0];
    if (throne.t <= 1) {
      land(throne, q, to[1]);
    }
  } else {
    const floor = floorAt(room.world, q.x, q.z, q.y + STEP_H);
    const flies =
      shelled || throne.act === ACT.HOVER || throne.act === ACT.CAST || throne.act === ACT.SINK;
    if (shelled) {
      // Nothing moves him: the balls leave from round that point.
      [q.x, q.y, q.z] = [ax, ay + FLOAT, az];
      [q.vx, q.vy, q.vz] = [0, 0, 0];
    } else if (flies && throne.phase === PHASE.STORM) {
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
