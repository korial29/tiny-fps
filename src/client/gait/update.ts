import { wallCadence, wallOn } from './wallrun';
import { DASH_COOLDOWN, DASH_TICKS } from '../../shared/constants/movement';
import { DOWN_TICKS } from '../../shared/constants/guns';
import { gunsOf } from '../../shared/assault/gun';
import { TICK_HZ } from '../../shared/constants/core';
import { onChain } from '../../shared/ninja/grapple';
import { OPEN_TICKS } from '../../shared/constants/blade';
import { TOWARD, floored } from '../../shared/physics';
import { FALL, MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { damp, sway } from './spring';
import type { Floor, Seat } from './types';
import { SOLE, arc, clamp, ease, rnd, roll } from './maths';
import type { Key } from './moves';
import { GAITS, MOVE, SPEEDS, THROW, stroke, strokeRate, strokeShare } from './moves';
import {
  BANK,
  DIP,
  HIP,
  KA,
  KAMAE,
  KR,
  LEAN,
  LOW,
  LOW_GUARD,
  STEP,
  TELEPORT,
  UP,
  VX,
  VZ,
  W,
  WIDE,
  YAW,
} from './constants';
import { checks, fidget } from './fidget';
import { balanceOf, staggerOn } from './stagger';
import { STAGGER_CADENCE, STAGGER_HOLD, STAGGER_PACE, STAGGER_PHASE } from './data/stagger';
import { borneOn } from './borne';
import { leapOn } from './leap';
import { landOn } from './land';
import { vaultOn } from './vault';
import { ledgeOn, standing } from './ledge';
import type { World } from '../../shared/world';
import type { State } from './state';
import { rideDeck } from './deck';
import { RIDE } from './data/deck';
import { BRACE, GUN_STEP, MOUNT_RATE } from './data/gun';
import { gunHeel, gunOn } from './gun';
import { AFTER_LOCK, EASE, LIVE } from '../ready/data';
import { drift, paced } from '../ready/life';
import { chopOf, seedOf } from '../ready/trunk';
import { BACK_TD, BACK_TO, BULGE, KEEP_SIDE, LATERAL, PULL, STRAFE_GAP } from './data/moves';

/** Under this speed against a barge's deck (m/s) he stands on it. */
const STILL = 0.5;
const WIDE_REACH = LATERAL * LATERAL - 1;
/**
 * How far a foot is from under its hip (`dx`, `dz`), a step across (`rx`, `rz`) counting for
 * more: a leg reaches less far out to the side than ahead or behind.
 */
const reach = (dx: number, dz: number, rx: number, rz: number) => {
  const a = dx * rx + dz * rz;
  return Math.sqrt(dx * dx + dz * dz + WIDE_REACH * a * a);
};
export const update = (
  me: State,
  p: PlayerState,
  dt: number,
  floor?: Floor,
  seat?: Seat,
  world?: World,
) => {
  dt = clamp(dt, 0, 0.1);
  // On a running barge the deck carried him since the last frame, the one it grounds in too: his
  // feet ride with it.
  if (me.decked && me.known && Math.hypot(p.x - me.q.x, p.y - me.q.y, p.z - me.q.z) <= TELEPORT) {
    rideDeck(me, me.decked);
  }
  me.fresh = !me.known || Math.hypot(p.x - me.q.x, p.y - me.q.y, p.z - me.q.z) > TELEPORT;
  // Braced on a deck as he boards (at once if he is first seen there) and stands, out of it as he
  // walks or jumps there and once ashore.
  const braced = +(!!me.deck && p.mode == MODE.GROUND && Math.hypot(p.vx, p.vz) < STILL);
  me.aboard = me.fresh
    ? braced
    : me.aboard + (braced - me.aboard) * (1 - Math.exp(-dt / RIDE.ease));
  const walks = p.mode == MODE.GROUND || p.mode == MODE.CROUCH;
  const air = p.mode == MODE.AIR || onChain(p.mode);
  // The stride sees the velocity a moment late, so that a stop or a turn moves the feet smoothly.
  const set = (i: number, to: number, w: number) => {
    if (me.fresh) {
      [me.sp[i], me.sp[i + 1]] = [to, 0];
    } else {
      damp(me.sp, i, to, w, dt);
    }
  };
  set(VX, p.vx, 12);
  set(VZ, p.vz, 12);
  const [vx, vz] = [me.sp[VX], me.sp[VZ]];
  // The stride's speed is the player's, eased on its own: turning back, the eased velocity goes
  // through naught in a few frames while he runs on, and the stride stopped and set off again in
  // them, the hips sinking into the guard and out (issue #810). Along a line it is the same.
  set(me.GO, Math.sqrt(p.vx * p.vx + p.vz * p.vz), 12);
  me.v = me.sp[me.GO];
  const way = vx * vx + vz * vz > 1 ? Math.atan2(-vx, -vz) : p.yaw;
  if (me.fresh) {
    const id = p.id;
    me.who = [
      1 + 0.08 * (rnd(id, 0) - 0.5),
      1 + 0.16 * (rnd(id, 1) - 0.5),
      1 + 0.16 * (rnd(id, 2) - 0.5),
      0.03 * (rnd(id, 3) - 0.5),
      0.05 + 0.04 * rnd(id, 4),
      rnd(id, 6),
    ];
    me.ph = me.v > 0.25 ? rnd(id, 5) : rnd(id, 5) < 0.5 ? 0.05 : 0.55;
    [me.steps, me.time, me.flip, me.kick, me.fall, me.grounded, me.built] = [
      0,
      0,
      0,
      0,
      0,
      false,
      -1,
    ];
    me.wall = p.yaw;
  } else {
    if (air && me.q.mode == MODE.AIR && p.jumps < me.q.jumps && p.vy > me.q.vy) {
      me.flip = 1e-3;
    }
    if (air) {
      me.fall = Math.min(me.fall, p.vy);
    } else {
      if (me.q.mode == MODE.AIR && (walks || p.mode == MODE.SLIDE) && me.fall < -3) {
        me.kick = clamp(-me.fall / 12, 0.3);
      }
      me.fall = 0;
    }
    if (me.flip) {
      me.flip += dt * (air ? 2.2 : 8);
      me.flip = me.flip >= 1 ? 0 : me.flip;
    }
  }
  me.time += dt;
  me.kick *= Math.exp(-dt * 7);
  // A jump's take-off and flight, read before the feet leave their stance.
  leapOn(me, p, me.q, air, dt, floor);
  borneOn(me, p, dt);

  // The moves other than the stride.
  const dir = TOWARD[p.wall];
  const wr = p.mode == MODE.WALLRUN;
  const hold = p.mode == MODE.HANG || p.mode == MODE.CLIMB;
  wallOn(me, wr, me.q.mode == MODE.WALLRUN, dt);
  if (wr) {
    [me.side, me.wn] = [dir[0] * Math.cos(way) - dir[1] * Math.sin(way) < 0 ? -1 : 1, dir];
  }
  if (hold && p.wall) {
    me.wall = Math.atan2(-dir[0], -dir[1]);
    if (p.mode == MODE.HANG || !me.held) {
      me.lip = [p.x, p.z, dir[0], dir[1], 0];
    }
    me.lip[4] = p.edge;
  }
  me.held = hold;
  ledgeOn(me, p, dt);
  const cling = p.mode == MODE.CLING;
  if (cling && p.wall === SIDE.CEILING) {
    // All the pose is the xeno's own there (xeno/fours.ts).
    me.wall = p.yaw;
  } else if (cling && p.wall) {
    [me.wall, me.cn] = [Math.atan2(-dir[0], -dir[1]), dir];
    me.cph = (me.cph + dt * 1.6 * (Math.abs(p.vy) + Math.hypot(p.vx, p.vz))) % 1;
  }
  if (p.mode == MODE.SWIM) {
    me.swimPh = (me.swimPh + dt * strokeRate(me.v)) % 1;
    stroke(me.swimRow, me.swimPh, strokeShare(me.v));
  }
  [
    air,
    air && p.vy > 0.5,
    p.dash > DASH_COOLDOWN - DASH_TICKS,
    wr && me.side < 0,
    wr && me.side > 0,
    p.mode == MODE.HANG,
    p.mode == MODE.CLIMB || (!me.own && standing(me.ledge)),
    p.mode == MODE.SLIDE,
    // A bump's stumble is its stagger's (stagger.ts), not the reel.
    p.stun > 0 && !p.bump,
    me.flip && Math.sqrt(Math.sin(Math.PI * me.flip)),
  ].forEach((g, i) => set(W + 2 * i, +g, 12));
  // Floored by an arc, he lies as one down, falling faster.
  // A parried attacker's stumble (OPEN_TICKS) starts over floored()'s count too, but he keeps his feet.
  me.fallen = floored(p) && (me.fallen || me.fresh || p.stun > OPEN_TICKS);
  set(W + 2 * MOVE.DOWN, +(p.down > 0 || me.fallen), me.fallen ? 9 : 5);
  const rides = p.mode == MODE.RIDE;
  set(W + 2 * MOVE.RIDE, +rides, 14);
  set(W + 2 * MOVE.CLING, +cling, 12);
  set(W + 2 * MOVE.SWIM, +(p.mode == MODE.SWIM), 8);
  me.sat = rides ? (seat ?? { yaw: p.yaw, pitch: 0, roll: 0, steer: 0, s: 1 }) : me.sat;
  // On a bunker's gun (as drawn, assault/gun/rider.ts): the hands go onto its grips (reach.ts).
  const post =
    p.gun === undefined ? undefined : world?.def.assault && gunsOf(world.def.assault)[p.gun]?.gun;
  me.mount = me.fresh
    ? +!!post
    : me.mount + (+!!post - me.mount) * (1 - Math.exp(-dt * MOUNT_RATE));
  if (post && !me.own) {
    gunOn(me, p, dt, me.fresh || !me.gun);
  }
  me.gun = post ? { seat: post, yaw: p.yaw, pitch: p.pitch } : me.mount > 0.01 ? me.gun : undefined;
  me.armed =
    !p.fists &&
    (p.ammo >= 0 || !!p.railed || !!p.rifled || !!p.flaked || !!p.rocketed || !!p.wield);
  // A roll or a hard landing, once it knows what is in the hands.
  landOn(me, p, dt);
  vaultOn(me, p, dt, world);
  set(me.KEN, +(!!p.wield && me.bow > 0), 10);
  set(me.BARE, +(!me.armed && me.bow > 0 && !p.down), 8);
  set(LOW, +(p.mode == MODE.CROUCH), 12);
  set(UP, hold ? clamp((1.7 - me.lip[4] + p.y) / 1.2) : 0, 14);
  set(DIP, me.kick, 26);

  // Lean with speed and acceleration, bank with the turn of the heading.
  // The body leans into its acceleration, whichever way it goes: forward as it starts, back as it
  // brakes, to the side into a turn, a sidestep or a change of direction. The acceleration is the
  // slope of the eased velocity, and the lean passes its mark and settles (sway).
  const [ys, yc] = [Math.sin(me.yaw), Math.cos(me.yaw)];
  const [ax, az] = me.fresh ? [0, 0] : [me.sp[VX + 1], me.sp[VZ + 1]];
  const ahead = -(vx * ys + vz * yc);
  const right = vx * yc - vz * ys;
  const run = Math.sign(ahead) * clamp((Math.abs(ahead) - 1.5) * 0.028, 0, 0.22);
  // A stumble throws the trunk itself (KA, KR).
  // So does a bump's stagger (stagger.ts), to its end: he is not leaning into a run that way, nor
  // turning to it (YAW) as the balance eases out, which left the body 3 degrees off the look.
  const g = me.stagger;
  const firm =
    1 - Math.max(me.sp[W + 2 * MOVE.STUN], g.t >= STAGGER_HOLD ? 1 : Math.min(1, balanceOf(g)));
  const lean = (ahead > 0 ? run : run / 2) + firm * clamp(-(ax * ys + az * yc) * 0.014, -0.3, 0.3);
  const bank = firm * clamp(0.3 * Math.atan((az * ys - ax * yc) / 9.8), -0.4, 0.4);
  if (me.fresh) {
    [me.sp[LEAN], me.sp[LEAN + 1], me.sp[BANK], me.sp[BANK + 1]] = [lean, 0, bank, 0];
  } else {
    sway(me.sp, LEAN, lean, 8, dt);
    sway(me.sp, BANK, bank, 9, dt);
  }
  const going = clamp(me.v / 2);
  // Measured from the look: the hips already turn toward the travel.
  me.odd = going * clamp(1 + (vx * Math.sin(p.yaw) + vz * Math.cos(p.yaw)) / Math.max(me.v, 1e-3));
  me.strafe = (going * right) / Math.max(me.v, 1e-3);
  // Not one who is thrown: he does not run that way.
  set(YAW, 0.7 * Math.sin(arc(p.yaw, way)) * going * firm, 10);
  // The hips trail a turn of the look and catch up; the trunk twists to keep the chest on it.
  me.sp[me.TRAIL] =
    me.fresh || !me.bow ? 0 : clamp(me.sp[me.TRAIL] + arc(p.yaw, me.q.yaw), -0.9, 0.9);
  set(me.TRAIL, 0, post && !me.own ? BRACE.trail : 10);
  const sw = (k: number) => me.sp[W + 2 * k];
  const turned = clamp(sw(MOVE.DASH) + sw(MOVE.WALL_L) + sw(MOVE.WALL_R) + sw(MOVE.SLIDE));
  const face = p.yaw + arc(p.yaw, way) * turned;
  const hung = clamp(sw(MOVE.HANG) + sw(MOVE.CLIMB) + sw(MOVE.CLING));
  me.yaw = face + arc(face, me.wall) * hung;
  // On the move the hips go the way of the travel (YAW): they trail the look standing only, and not one who is down.
  me.loose = (1 - turned) * (1 - hung) * (1 - clamp(sw(MOVE.RIDE))) * (1 - going) * +!p.down;
  me.yaw += me.sp[YAW] * (1 - turned) + me.sp[me.TRAIL] * me.loose;
  if (p.down > 0 && p.fell) {
    if (!(me.q.down > 0) || me.fresh) {
      const a = ((p.fell & 31) * Math.PI) / 16;
      const r = arc(me.yaw, a);
      const shot = (me.how = p.fell >> 5) == FALL.SHOT;
      me.dead = (DOWN_TICKS - p.down) / TICK_HZ;
      // Shot: thrown face first or on his back, whichever the body turns the less for, as far as
      // the floor goes on at his height. Struck: over to the side the blow pushes.
      me.lay = (shot ? Math.cos(r) : -Math.sin(r)) < 0 ? -1 : 1;
      [me.y0, me.y1] = [me.yaw, shot ? a + (me.lay < 0 ? Math.PI : 0) : me.yaw];
      me.far = 0;
      while (
        me.far < THROW &&
        Math.abs(
          (floor?.(p.x - Math.sin(a) * (me.far + 0.4), p.z - Math.cos(a) * (me.far + 0.4)) ?? p.y) -
            p.y,
        ) < 0.3
      ) {
        me.far += 0.4;
      }
    }
    me.dead += dt;
    me.yaw = me.y0 + arc(me.y0, me.y1) * ease(me.dead / 0.2);
  } else {
    me.how = 0;
  }
  // Seated, the body faces the rover's nose.
  if (me.sat) {
    me.yaw += arc(me.yaw, me.sat.yaw) * clamp(sw(MOVE.RIDE));
  }
  // The push of a tackle in the body's frame, taken off the velocity as it lands and eased out as it slides away.
  const [kc, ks] = [Math.cos(me.yaw), Math.sin(me.yaw)];
  const hit = me.stagger.t < 0;
  staggerOn(me.stagger, p, me.yaw, me.fresh ? 0 : dt);
  me.stagger.ph = hit ? me.ph : me.stagger.ph;
  set(KA, p.stun > 0 && !p.bump ? clamp(-(p.vx * ks + p.vz * kc) / 4.2, -1, 1) : 0, 18);
  set(KR, p.stun > 0 && !p.bump ? clamp((p.vx * kc - p.vz * ks) / 4.2, -1, 1) : 0, 18);
  [me.look, me.pitch, me.at] = [p.yaw, p.pitch, [p.x, p.y, p.z]];

  // The stride's numbers at this speed.
  const i = me.v < SPEEDS[1] ? 0 : 1;
  const t = clamp((me.v - SPEEDS[i]) / (SPEEDS[i + 1] - SPEEDS[i]));
  for (const k in GAITS) {
    const r = GAITS[k as Key];
    me.P[k as Key] = r[i] + (r[i + 1] - r[i]) * t;
  }
  me.gate = ease((me.v - 0.2) / 1.2);
  // Sideways and backward nobody strides out: quicker, shorter, lower steps, the arms quieter.
  me.P.s *= 1 - 0.2 * me.odd;
  me.P.lift *= 1 - 0.2 * me.odd;
  me.P.aa *= 1 - 0.5 * me.odd;
  // Backward, the foot lands on its ball and leaves over its heel (BACK_TD, BACK_TO).
  const rev = going * clamp(-ahead / Math.max(me.v, 1e-3));
  me.P.td += (BACK_TD - me.P.td) * rev;
  me.P.to += (BACK_TO - me.P.to) * rev;
  // A stumble takes quick catching steps; along a wall a sprinter's cadence, from the speed
  // alone (wallrun.ts).
  const cadence = wr
    ? wallCadence(me.v)
    : me.P.f *
      me.who[0] *
      (0.35 + 0.65 * clamp(me.v / 1.4)) *
      (1 + 0.5 * sw(MOVE.STUN) + STAGGER_CADENCE * balanceOf(me.stagger)) *
      (1 + 0.3 * me.odd);
  me.duty = clamp((me.P.s * cadence) / Math.max(me.v, 0.1), 0.2, 0.62);
  const [rx, rz] = [Math.cos(me.yaw), -Math.sin(me.yaw)];
  const ground = (x: number, z: number) => {
    const g = floor ? floor(x, z) : p.y;
    return Math.abs(g - p.y) < 0.6 ? g : p.y;
  };
  // Stopped for good while the eased velocity still runs down: the feet come in at once.
  const idle = me.v <= 0.25 || (me.v < 2 && p.vx * p.vx + p.vz * p.vz < 0.01);
  // No gesture in a stumble or a lock (a saber lock, a glory kill): the count starts again after.
  me.stood =
    me.fidgets && !post && idle && walks && !p.down && !p.stun && !p.lock && !me.fresh
      ? me.stood + dt
      : 0;
  // The class's stance: standing on his feet, not crouched, thrown, locked nor at a bunker's gun.
  me.tame = p.lock ? AFTER_LOCK : Math.max(me.tame - dt, 0);
  // A bump's stagger leaves it as it was: he is back in it as he stands again (stagger.ts).
  const stands =
    p.mode == MODE.GROUND &&
    !p.down &&
    !me.tame &&
    !post &&
    (me.stagger.t >= 0 ? me.braced : idle && !p.stun);
  me.braced = stands;
  const stance = stands ? me.stance : undefined;
  // At a gun the feet stand in its brace (gun.ts), but the own body's.
  const brace = post && !me.own ? BRACE : undefined;
  const taut = !!stance && !(stance.yields && p.reload);
  set(me.READY, +taut, EASE[+!taut]);
  me.fid = fidget(me.stood, p.id, checks(p));
  const settled = Math.abs(arc(me.yaw, me.faced)) < 1e-4;
  me.faced = me.yaw;
  const both = me.grounded && walks && me.feet[0].on && me.feet[1].on;
  /** Where a foot stands at rest and on the move, and the way it points. */
  const home = (n: number) => {
    const s = n ? 1 : -1;
    const row = brace ?? stance;
    const [wide, fore] = row
      ? [row.wide[n], row.fore[n]]
      : idle
        ? [
            WIDE + LOW_GUARD[0] * me.sp[me.BARE],
            s * (STEP + KAMAE[0] * me.sp[me.KEN] + LOW_GUARD[1] * me.sp[me.BARE]),
          ]
        : [HIP, 0];
    return [
      p.x + rx * s * wide - Math.sin(me.yaw) * fore,
      p.z + rz * s * wide - Math.cos(me.yaw) * fore,
      me.yaw - s * (me.who[4] + (row?.toe[n] ?? 0)),
    ];
  };
  /** How far a heel is off the floor standing: the sword guard's left one, or the stance's, alive. */
  const heel = (n: number) => {
    if (brace) {
      return gunHeel(me, n) * me.mount;
    }
    const guard = n ? 0 : KAMAE[1] * me.sp[me.KEN];
    const k = me.sp[me.READY];
    if (!me.stance || k < 0.002) {
      return guard;
    }
    const own =
      1 + LIVE.heel[0] * drift(paced(me.time, me.stance), seedOf(p.id) + 50 + n, LIVE.heel[1]);
    // On a deck a jolt of the chop lifts a heel a moment, the right one first.
    const jolt = RIDE.jolt.heel[n] * chopOf(me, seedOf(p.id), 0.04 * (1 - n));
    return guard + (me.stance.heel[n] * own + jolt - guard) * k;
  };
  let [step, hurry] = [-1, 0];
  if (both && idle) {
    // Standing, a foot that is no longer under the body steps there, one at a time: a turn of the
    // look turns the body over planted feet, which never spin on the floor.
    const off = me.feet.map((f, n) => {
      const [hx, hz, hy] = home(n);
      return Math.hypot(f.px - hx, f.pz - hz) + 0.25 * Math.abs(arc(f.fy, hy));
    });
    step = +(off[1] > off[0]);
    // Feet left far apart by a stop come in fast.
    hurry = off[step];
    step = hurry > (brace ? GUN_STEP[+settled] : 0.1) ? step : -1;
  } else if (both && me.still && me.gate < 0.2) {
    // Setting off, the foot behind leaves at once; sideways, the foot on that side steps out
    // first, so that the body does not go over the other and cross the legs.
    const back = me.feet.map(f => (f.px - p.x) * vx + (f.pz - p.z) * vz);
    // Across the look (the body's own yaw lags it).
    const aside =
      Math.abs(vx * Math.cos(p.yaw) - vz * Math.sin(p.yaw)) >
      Math.abs(vx * Math.sin(p.yaw) + vz * Math.cos(p.yaw));
    step = +(aside ? back[1] > back[0] : back[1] < back[0]);
  }
  if (step >= 0 && !idle) {
    me.ph = (1 + me.duty - step / 2) % 1;
  }
  me.still = idle;
  me.pace = step < 0 ? me.pace : 3.5 + 12 * Math.min(hurry, 0.6);
  const advance = walks && !idle;
  if (advance || wr) {
    const h = Math.floor(me.ph * 2);
    me.ph = (me.ph + cadence * dt) % 1;
    // Along a wall the feet plant nowhere: a step each half of the stride, as they swing.
    me.steps += +(wr && Math.floor(me.ph * 2) != h);
  } else if (me.stagger.t >= 0 && idle) {
    // Standing again after a bump's catching steps, the stride's phase goes back to the hit's.
    const back = ((me.stagger.ph - me.ph + 1.5) % 1) - 0.5;
    me.ph = (me.ph + back * (1 - Math.exp(-STAGGER_PHASE * dt)) + 1) % 1;
  }
  me.feet.forEach((f, n) => {
    const s = n ? 1 : -1;
    const u = (me.ph + n / 2) % 1;
    const [hx, hz, hy] = home(n);
    if (!walks) {
      f.fy = hy;
      // Off the ground the foot rides with the body and eases to hanging under the hip.
      const k = me.fresh ? 0 : Math.exp(-10 * dt);
      const o = me.fresh ? [0, 0, 0] : [f.x - me.q.x, f.y - me.q.y, f.z - me.q.z];
      f.x = p.x + o[0] * k + (hx - p.x) * (1 - k);
      f.y = p.y + o[1] * k + SOLE * (1 - k);
      f.z = p.z + o[2] * k + (hz - p.z) * (1 - k);
      [f.th, f.tw, f.w, f.on, f.u, f.k] = [f.th * k, f.tw * k, 0, false, u, -1];
      return;
    }
    if (!me.grounded) {
      [f.px, f.pz, f.gy, f.on, f.fy, f.pw] = [hx, hz, ground(hx, hz), true, hy, 1];
      if (me.fresh) {
        [f.x, f.y, f.z, f.th, f.tw] = [hx, f.gy + SOLE, hz, 0, 1];
      }
    }
    if (
      f.on &&
      (step == n ||
        (advance &&
          (u >= me.duty ||
            reach(f.x - hx, f.z - hz, rx, rz) > 0.56 + 0.12 * Math.abs(me.strafe) ||
            // ...or once the body has gone past it sideways, under the other hip.
            s * ((f.x - p.x) * rx + (f.z - p.z) * rz) < -HIP)))
    ) {
      [f.on, f.lx, f.ly, f.lz, f.dl, f.la] = [false, f.x - p.x, f.y, f.z - p.z, u, f.fy];
      [f.k, f.lt] = [idle ? 0 : -1, f.th];
    } else if (!f.on && f.k < 0 == idle) {
      // A swing goes on from where the foot is when the body stops, or sets off, under it.
      [f.lx, f.ly, f.lz, f.dl, f.la, f.k] = [f.x - p.x, f.y, f.z - p.z, u, f.fy, idle ? 0 : -1];
      [me.pace, f.lt] = [5, f.th];
    } else if (!f.on && (idle ? f.k >= 1 : u < f.u)) {
      const [fx, fz] = [-Math.sin(f.fy), -Math.cos(f.fy)];
      const [df] = roll(me.P.td * me.gate);
      [f.on, f.px, f.pz, f.gy, f.k, f.pw] = [true, f.x - fx * df, f.z - fz * df, f.tg, -1, 1];
      me.steps++;
      [me.plant.x, me.plant.y, me.plant.z, me.plant.yaw, me.plant.side] = [
        f.px,
        f.gy,
        f.pz,
        f.fy,
        n ? 1 : -1,
      ];
      me.plant.n++;
    }
    f.u = u;
    if (f.on) {
      if (idle && me.feet[0].on && me.feet[1].on && settled && !brace) {
        // The last centimetres, too little for a step: a guard that widens, not a body that turns.
        const k = 1 - Math.exp(-4 * dt);
        f.px += (hx - f.px) * k;
        f.pz += (hz - f.pz) * k;
        f.gy += (ground(hx, hz) - f.gy) * k;
        f.fy += arc(f.fy, hy) * k;
      }
      const [fx, fz] = [-Math.sin(f.fy), -Math.cos(f.fy)];
      f.x0 = clamp(u / me.duty);
      // In the sword guard the left heel is off the floor.
      f.th =
        me.gate * (me.P.td * (1 - ease(f.x0 / 0.25)) + me.P.to * ease((f.x0 - 0.55) / 0.45)) -
        heel(n) * (1 - me.gate);
      const [df, dy] = roll(f.th);
      [f.x, f.y, f.z] = [f.px + fx * df, f.gy + SOLE + dy, f.pz + fz * df];
      // A foot left far behind by a change of direction carries no weight: the body does not sink to it.
      // Nor one the body pulls away from faster than the stride knows (PULL): setting off or
      // turning back, the eased velocity lags the player's.
      const [ox, oz] = [p.x - f.x, p.z - f.z];
      const pull = ((p.vx - vx) * ox + (p.vz - vz) * oz) / Math.max(Math.hypot(ox, oz), 0.05);
      // A weight given up does not come back in the same stride, as the pull eases while the
      // body is still going away from the foot: only standing, slowly.
      f.pw = Math.min(
        1 - ease((pull - PULL[0]) / (PULL[1] - PULL[0])),
        idle ? 1 - (1 - f.pw) * Math.exp(-PULL[2] * dt) : f.pw,
      );
      f.w =
        (1 - me.gate * (1 - ease(Math.min(f.x0, 1 - f.x0) / 0.12))) *
        (1 - ease((Math.hypot(f.x - hx, f.z - hz) - 0.47) / 0.15)) *
        f.pw;
      // Standing, the toes take the whole bend of a raised heel (the sword guard's) whatever the
      // stride's phase was left at: after a bump's catching steps it was the other one's.
      f.tw = 1 - me.gate * (1 - ease(f.x0 * 10));
    } else {
      // Fly from where the foot left to where it will land, both measured from the pelvis: the
      // foot rides with the body and swings forward once the heel is up.
      // A bump's last catching steps hurry home, to stand by the stagger's end.
      const pace = me.pace + (me.stagger.t >= 0 ? STAGGER_PACE : 0);
      f.k = idle ? Math.min(f.k + pace * dt, 1) : -1;
      const sw = idle ? f.k : clamp((u - f.dl) / (1 - f.dl + 1e-6));
      const [ax, az] = [
        (me.P.k * me.duty) / cadence,
        (1 - u) / cadence + (me.P.k * me.duty) / cadence,
      ];
      // Sideways the legs pass one before the other, not through each other.
      const gap = STRAFE_GAP * s * me.strafe;
      let [tx, tz] = idle
        ? [hx - p.x, hz - p.z]
        : [
            vx * ax + rx * s * me.P.lat + Math.sin(me.yaw) * gap,
            vz * ax + rz * s * me.P.lat + Math.cos(me.yaw) * gap,
          ];
      // A foot lands on its own side of the hips, never across the other leg's line: running
      // sideways, the trailing foot comes up to the leading one rather than past it.
      const cross = Math.min(0, s * (tx * rx + tz * rz) - KEEP_SIDE);
      tx -= s * rx * cross;
      tz -= s * rz * cross;
      f.tg = idle
        ? ground(hx, hz)
        : ground(p.x + vx * az + rx * s * me.P.lat, p.z + vz * az + rz * s * me.P.lat);
      // At a gun the foot lands with its heel already as high as it stands there.
      const [td, to] = [brace ? -heel(n) : me.P.td * me.gate, me.P.to * me.gate];
      const e = ease((sw - 0.12) / 0.78);
      // ...and further apart halfway, where they pass.
      const by = BULGE * s * me.strafe * Math.sin(Math.PI * e);
      f.x = p.x + f.lx + (tx - f.lx) * e + Math.sin(me.yaw) * by;
      f.z = p.z + f.lz + (tz - f.lz) * e + Math.cos(me.yaw) * by;
      f.y =
        f.ly +
        (f.tg + SOLE + roll(td)[1] - f.ly) * ease(sw * 1.5) +
        me.P.lift * (brace ? BRACE.lift : idle ? 0.6 : 1) * Math.sin(Math.PI * Math.pow(sw, 0.6));
      f.fy = f.la + arc(f.la, hy) * e;
      // The toes push off from the pitch the foot left with: no jump as it leaves.
      const off = f.lt + (to - f.lt) * ease(sw * 6);
      f.th = off + (td - off) * ease(sw) + 0.15 * Math.sin(Math.PI * sw);
      f.tw = 1 - ease(sw * 4);
      f.w = 0;
    }
  });
  me.grounded = walks;
  [me.world, me.floor] = [world, floor];
  me.dirty = true;
  Object.assign(me.q, p);
  me.known = true;
  me.decked = me.deck;
};
