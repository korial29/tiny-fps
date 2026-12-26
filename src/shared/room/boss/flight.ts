// A boss off the floor: the Jarl in his leap (jarl/leap.ts), the Dictator (docs/BOSS.md "STORM", "SHELL"): the host moves him by his act instead
// of the physics, smoothly, for nobody predicts him (he is a bot): he sways high, sinks low, falls to
// his knee, comes down from his throne, and floats still in his shell. Kazehime has her own ways (kaze/flight.ts).
import { lairOf } from '../../boss';
import {
  FALL_ACCEL,
  FLOAT,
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
import { MODE } from '../../types';
import type { Room } from '../../room';
import type { Player } from '../shared';
import { drift, land, mix, smooth } from './hover';
import { soar } from './jarl/leap';
import { float } from './kaze/flight';

const DT = 1 / TICK_HZ;
/** Radians a tick he turns to his mark in the air. */
const TURN = 0.06;
/** His way down from his throne rises that much over the straight line. */
const ARCH = 3;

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

/** A step of the Dictator in the air, in place of the physics'; false when he is on the floor. */
export const aloft = (room: Room, p: Player): boolean => {
  const throne = room.ctf.boss;
  const q = p.state;
  if (!throne?.air || throne.boss !== p.info.id || q.down) {
    return false;
  }
  if (throne.kind === 'kazehime') {
    float(room, throne, q);
    room.ctf.moved(q);
    return true;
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
