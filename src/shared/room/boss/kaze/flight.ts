// Kazehime off the floor (docs/KAZEHIME.md "The body"): over her altar, over the eye of her cyclone, along the lane
// of her dive, low once spent; hurt out of the air, she falls to the floor. Nobody predicts her: she is a bot.
import { lairOf } from '../../../boss';
import { FALL_ACCEL } from '../../../boss/acts';
import { ACT, PHASE } from '../../../boss/data';
import { DIVE, FLY, FLY_ACCEL, HEIGHT, KAZE_BOX, ROAM, ROAM_R } from '../../../boss/kaze/data';
import type { Throne } from '../../../boss/match';
import { toward, turn } from '../../../bot/geometry';
import { PLAYER_H, STEP_H, TICK_HZ } from '../../../constants/core';
import type { Vec3 } from '../../../nav';
import { floorAt, forward, norm, shove } from '../../../physics';
import { enter } from '../../../physics/state';
import { MODE } from '../../../types';
import type { Lane, PlayerState } from '../../../types';
import type { Room } from '../../../room';
import { drift, land, mix, smooth } from '../hover';

const DT = 1 / TICK_HZ;
/** Radians a tick she turns to her mark. */
const TURN = 0.08;

/** What is left each tick of a speed over FLY. */
const BRAKE = 0.85;

/** The acts that put her on the floor. */
const DOWN: ReadonlySet<number> = new Set([ACT.FALLEN, ACT.KNEEL, ACT.BROKEN]);

/** Ticks her dive takes along `lane`. */
export const diveTicks = (lane: Lane): number => Math.ceil((lane.run * TICK_HZ) / DIVE.v);

/** Where she is `s` metres down her lane, over the floor `floor`. */
export const divesAt = (lane: Lane, floor: number, s: number): Vec3 => {
  const [fx, fz] = forward(lane.yaw);
  const u = smooth(Math.min(1, s / DIVE.drop));
  return [lane.x + fx * s, floor + HEIGHT.eye + (HEIGHT.low - HEIGHT.eye) * u, lane.z + fz * s];
};

/** Where she wants to be, `floor` the arena's, with no lane to follow. */
const spot = (throne: Throne, [ax, ay, az]: readonly number[], q: PlayerState): Vec3 => {
  const { eye } = throne.kaze;
  if (throne.phase === PHASE.EYE) {
    return throne.act === ACT.SPENT
      ? [q.x, ay + HEIGHT.low, q.z]
      : [eye?.x ?? ax, ay + HEIGHT.eye, eye?.z ?? az];
  }
  if (throne.sealed()) {
    return [ax, ay + HEIGHT.altar, az];
  }
  const a = (2 * Math.PI * throne.now) / ROAM;
  return [ax + ROAM_R * Math.cos(a), ay + HEIGHT.low, az + ROAM_R * Math.sin(a)];
};

/** To `to` in one tick, her speed that of the way. */
const put = (q: PlayerState, to: Vec3): void => {
  [q.vx, q.vy, q.vz] = [(to[0] - q.x) / DT, (to[1] - q.y) / DT, (to[2] - q.z) / DT];
  [q.x, q.y, q.z] = to;
};

/** A step of hers in the air, in place of the physics'. */
export const float = (room: Room, throne: Throne, q: PlayerState): void => {
  const { arena } = lairOf(room.mapName, room.world.def, throne.kind);
  const { lane, from } = throne.kaze;
  [q.stun, q.daze, q.slow, q.zap, q.bump, q.ev, q.fall] = [0, 0, 0, false, false, 0, 0];
  if (q.mode !== MODE.AIR) {
    enter(q, MODE.AIR);
  }
  [q.ground, q.pitch] = [false, 0];
  if (DOWN.has(throne.act)) {
    const floor = floorAt(room.world, q.x, q.z, q.y + STEP_H);
    q.vy -= FALL_ACCEL * DT;
    [q.vx, q.vz] = [q.vx * 0.9, q.vz * 0.9];
    [q.x, q.y, q.z] = [q.x + q.vx * DT, q.y + q.vy * DT, q.z + q.vz * DT];
    // Struck down in her dive she still has its speed: no wall nor cover lets her through.
    shove(q, room.world, PLAYER_H, KAZE_BOX[0]);
    if (q.y <= floor) {
      land(throne, q, floor);
    }
  } else if (lane && throne.act === ACT.DIVE_WIND) {
    put(q, mix(from, divesAt(lane, arena[1], 0), smooth(1 - (throne.t - 1) / DIVE.wind)));
  } else if (lane && throne.act === ACT.DIVE) {
    const s = lane.run - ((throne.t - 1) * DIVE.v) / TICK_HZ;
    put(q, divesAt(lane, arena[1], Math.max(0, s)));
  } else {
    if (Math.hypot(q.vx, q.vz) > FLY) {
      // Out of a dive: braked over a metre or two, or she would run on through the wall.
      [q.vx, q.vz] = [q.vx * BRAKE, q.vz * BRAKE];
    }
    drift(q, spot(throne, arena, q), FLY, FLY_ACCEL);
    shove(q, room.world, PLAYER_H, KAZE_BOX[0]);
  }
  const foe = room.players().find(o => o.info.id === throne.foe)?.state;
  if (lane) {
    q.yaw = norm(lane.yaw);
  } else if (foe && !DOWN.has(throne.act)) {
    const off = turn(q.yaw, toward(q.x, q.z, foe.x, foe.z));
    q.yaw = norm(q.yaw + Math.max(-TURN, Math.min(TURN, off)));
  }
  [q.x, q.y, q.z, q.yaw] = [q.x, q.y, q.z, q.yaw].map(Math.fround);
  [q.vx, q.vy, q.vz] = [q.vx, q.vy, q.vz].map(Math.fround);
};
