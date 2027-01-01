import { FALL_SAFE } from '../constants/health';
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import { GRAB_MAX, LOW_H, ROLL_LOCK, ROLL_TICKS, SPRINT_SPEED } from '../constants/movement';
import { WADE, navOf, stoops } from '../nav';
import { floorAt, forward, gravity, norm } from '../physics';
import { clear } from '../physics/collision';
import { surface } from '../physics/control';
import { DT } from '../physics/maths';
import { aim, air, airborne, hanging, hold } from '../routes/legs';
import type { Leg } from '../routes/legs';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { ray } from '../world';
import type { World } from '../world';
import {
  AHEAD,
  BACK,
  BRAKE,
  CLIMB_TRY,
  CROUCH,
  DASH,
  DASH_FAR,
  DASH_GAP,
  DASH_RUN,
  DETOURS,
  DUCK_FROM,
  FORWARD,
  HOP,
  HOP_DEPTH,
  JUMP,
  LEG_ROOM,
  SAFE,
  SPRINT,
  STUCK_JUMP,
  STUCK_PLAN,
  SWIM_TRY,
  TREAD,
  WIDE,
} from './constants';
import { flat, toward, turn } from './geometry';
import { BotState } from './state';
import type { Landing } from './sure';
import { OFF } from './sure/data';
import type { Flight, Move } from './types';

export class BotMove extends BotState {
  /**
   * The keys and yaw of the move, whether the bot may look away from it to shoot, and whether the
   * yaw must be kept to the letter (a leg of a route, as the tests fly it).
   */
  protected pilot(p: PlayerState): Move {
    const s = this.steps[this.step];
    const afloat = p.mode === MODE.SWIM;
    // In the water no leg is flown but a climb out (no jump): the link that put it there costs
    // more, and a new way is planned from where it floats.
    if (s?.leg && afloat && s.leg.k !== 'climb') {
      this.failed();
      this.goal = undefined;
      return { keys: 0, yaw: p.yaw, free: false, exact: true };
    }
    if (s?.leg) {
      return this.fly(p, s.leg);
    }
    if (!s) {
      return { keys: 0, yaw: this.aim, free: true, exact: false };
    }
    const [x, y, z] = s.to;
    const d = flat(p.x, p.z, x, z);
    // Off a drop or onto a box: it steers to come down on the point, and starts no leg in the air.
    // A swimmer swims to it as it walks.
    if (!p.ground && !afloat) {
      return {
        keys: this.alight(p, x, y, z),
        yaw: toward(p.x, p.z, x, z),
        free: false,
        exact: false,
      };
    }
    const last = this.step === this.steps.length - 1;
    // A point where a jump lands may stand against a wall: blocked close to it is there.
    const near = d < 2 && this.ticks - this.better > STUCK_JUMP;
    // Over a point it drops to (a hole in the floor it stands on, a wing's edge) it is not there yet.
    // Nor over its goal on a floor a drop under it: a ninja on the palace's gallery stood at a
    // parapet gap's edge for good over the Dictator at its foot, 0.6 m off flat (the user,
    // 2026-12-20: "corrige le ninja coincé"); it steps off to it.
    const under = p.y > y + 1 && Math.abs(floorAt(this.world!, x, z, y + STEP_H) - y) < 0.3;
    if (d < (last ? (under ? 0 : 1) : p.y < y + 1 ? 0.5 : 0) || (near && !last)) {
      if (!last) {
        this.next();
        return this.pilot(p);
      }
      // Afloat where the way ends short of the goal, it plans anew rather than float there.
      if (afloat && s.to !== this.goal) {
        this.goal = undefined;
      }
      return { keys: 0, yaw: this.gaze ?? this.aim, free: true, exact: false };
    }
    this.unstick(d);
    return this.walk(p, toward(p.x, p.z, x, z), d);
  }

  /**
   * A straight walk toward `want`: round a wall or a drop that hurts by the nearest turn that is open
   * (on the side it last went round, first), up a box low enough to jump onto, and a dash when the
   * way ahead is long, straight and open. It steps down onto a lower roof.
   */
  protected walk(p: PlayerState, want: number, d: number): Move {
    const w = this.world!;
    // Under what hangs low, and from a little before it: crouched, straight on (a sprint slides).
    const [fx, fz] = forward(want);
    const nav = navOf(w, this.climbs);
    if (
      p.ground &&
      [0, DUCK_FROM / 2, DUCK_FROM].some(t => stoops(nav, w, p.x + fx * t, p.y, p.z + fz * t))
    ) {
      return { keys: FORWARD | SPRINT | CROUCH, yaw: want, free: false, exact: true };
    }
    let yaw = want;
    let hop = false;
    let shut = true;
    for (const a of DETOURS) {
      // Under an order it looks for floor no farther than the point it walks to: past it lies the
      // next jump's gap, and on a beam it swerved at each step.
      const far = this.bidden && !a ? d : Infinity;
      const way = this.open(w, p, norm(want + a * this.side), AHEAD, far);
      if (way) {
        yaw = norm(want + a * this.side);
        hop = way === 'hop';
        shut = false;
        if (a) {
          this.side = Math.sign(a * this.side);
        }
        break;
      }
    }
    // Shut every way, it stands: a new way comes when that lasts.
    if (shut && p.ground) {
      // Crouched with no room to stand (a swimmer come ashore under the wreck's flank, Landfall):
      // every look at a standing body's height is shut, so it creeps out low.
      const out =
        p.mode === MODE.CROUCH && !clear(w, p.x, p.z, p.y + STEP_H, p.y + PLAYER_H)
          ? DETOURS.map(a => norm(want + a * this.side)).find(a => this.creeps(w, p, a))
          : undefined;
      if (out !== undefined) {
        return { keys: FORWARD | CROUCH, yaw: out, free: false, exact: true };
      }
      return { keys: 0, yaw, free: true, exact: false };
    }
    let keys = FORWARD | SPRINT;
    // Before a leg, no jump or dash of its own: the leg's jump is from its point (onto a crate).
    if (!this.steps[this.step + 1]?.leg) {
      if (p.ground && hop && !(p.held & JUMP)) {
        keys |= JUMP;
      }
      if (Math.abs(turn(this.look, yaw)) < 0.15) {
        keys |= this.dash(w, p, yaw, d);
      }
    }
    return { keys, yaw, free: true, exact: false };
  }

  /** DASH when the way ahead is long, open and wide and the last dash is a while back, else 0. */
  protected dash(w: World, p: PlayerState, yaw: number, d: number): number {
    if (
      p.ground &&
      d > DASH_FAR &&
      !(p.held & DASH) &&
      this.ticks - this.dashed > DASH_GAP + (this.mate % 4) * 15 &&
      this.open(w, p, yaw, DASH_RUN) === 'open' &&
      this.wide(w, p, yaw)
    ) {
      this.dashed = this.ticks;
      return DASH;
    }
    return 0;
  }

  /** Whether the floor of a dash's run is wide: a metre each side of it, all along, no edge or beam. */
  protected wide(w: World, p: PlayerState, yaw: number): boolean {
    const [fx, fz] = forward(yaw);
    for (let t = 1; t <= DASH_RUN; t++) {
      for (const s of [-WIDE, WIDE]) {
        if (floorAt(w, p.x + fx * t - fz * s, p.z + fz * t + fx * s, p.y + STEP_H) < p.y - STEP_H) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Whether a body may walk `ahead` metres along `yaw` from where it stands: 'open', 'hop' over a box
   * it can jump onto, or false at a wall, the void or a drop that hurts (looked for `most` metres on).
   */
  protected open(
    w: World,
    p: PlayerState,
    yaw: number,
    ahead: number,
    most = Infinity,
  ): 'open' | 'hop' | false {
    const [fx, fz] = forward(yaw);
    const hurts = (SAFE * FALL_SAFE ** 2) / (2 * gravity(w));
    const far = Math.min(most, Math.max(ahead, AHEAD + BRAKE * Math.sqrt(p.vx ** 2 + p.vz ** 2)));
    const sea = w.def.water === undefined ? -Infinity : surface(w);
    const s = this.steps[this.step];
    const swims = p.mode === MODE.SWIM || !!s?.wet || (s?.to[1] ?? Infinity) <= sea + 0.05;
    // A floor under any part of the body holds it, as the physics has it: along a beam's edge too.
    for (let t = 0.5; t <= far; t += 0.5) {
      const [x, z] = [p.x + fx * t, p.z + fz * t];
      const y = p.y + HOP;
      const under = Math.max(
        floorAt(w, x, z, y),
        floorAt(w, x - fz * PLAYER_R, z + fx * PLAYER_R, y),
        floorAt(w, x + fz * PLAYER_R, z - fx * PLAYER_R, y),
      );
      // A drop that hurts, or a bed too near the kill floor (Landfall's lagoon): no way. Deep water
      // is one to a swimmer and to a bot whose way goes into it: it swims there, and no fall into
      // it hurts.
      if (!(swims && under < sea) && under < Math.max(p.y - hurts, w.def.floor + WADE)) {
        return false;
      }
    }
    const reach = Math.min(ahead, AHEAD);
    if (ray(w, [p.x, p.y + 1.9, p.z], [fx, 0, fz], reach) < reach) {
      return false;
    }
    // Open at the knees and up to the head: a box that floats over the floor (a wing's row over the
    // sand, Landfall) stops the body as a wall does, and is jumped onto the same way.
    let clear = true;
    for (let h = STEP_H + 0.01; clear && h < 1.9; h += 0.2) {
      clear = ray(w, [p.x, p.y + h, p.z], [fx, 0, fz], ahead) >= ahead;
    }
    if (clear || (ahead === AHEAD && this.stair(w, p, fx, fz))) {
      return 'open';
    }
    // A box to jump onto: low enough, with a floor behind it no lower than the bot stands, not a
    // trim or a beam over the void.
    if (ahead !== AHEAD) {
      return false;
    }
    for (let t = 1; t <= HOP_DEPTH; t += 0.5) {
      if (floorAt(w, p.x + fx * t, p.z + fz * t, p.y + HOP) < p.y - STEP_H) {
        return false;
      }
    }
    return 'hop';
  }

  /** Whether a crouched body has room along `yaw`, over a floor a step away at most or the water. */
  protected creeps(w: World, p: PlayerState, yaw: number): boolean {
    const [fx, fz] = forward(yaw);
    return [0.5, 1].every(t => {
      const [x, z] = [p.x + fx * t, p.z + fz * t];
      return (
        clear(w, x, z, p.y + STEP_H, p.y + LOW_H) &&
        (w.def.water !== undefined || floorAt(w, x, z, p.y + STEP_H) >= p.y - STEP_H)
      );
    });
  }

  /** Whether what stands in the way is a stair: floor all along, each rise one a body walks up. */
  protected stair(w: World, p: PlayerState, fx: number, fz: number): boolean {
    let y = p.y;
    for (let t = 0; t < AHEAD; t += TREAD) {
      const [x, z] = [p.x + fx * t, p.z + fz * t];
      for (const h of [STEP_H + 0.01, 1.2, PLAYER_H]) {
        if (ray(w, [x, y + h, z], [fx, 0, fz], TREAD) < TREAD) {
          return false;
        }
      }
      y = floorAt(w, x + fx * TREAD, z + fz * TREAD, y + STEP_H);
    }
    return true;
  }

  protected next(): void {
    this.step++;
    this.flight = undefined;
    this.best = Infinity;
    this.better = this.ticks;
  }

  /** Counts the progress toward the point it goes to: a new way when there has been none for a while. */
  protected unstick(d: number): void {
    if (d < this.best - 1) {
      [this.best, this.better] = [d, this.ticks];
    }
    if (this.ticks - this.better > STUCK_PLAN) {
      this.goal = undefined;
      // The next way round goes the other side.
      this.side = -this.side;
    }
  }

  /** One step of a leg of a route, the way test/routes.ts flies it. */
  protected fly(p: PlayerState, leg: Leg): Move {
    const f = (this.flight ??= { leg, ...air() });
    // A point blocked close by is reached too: a take-off can stand in a wall's lee.
    const go = (x: number, z: number, r: number, keys: number) => {
      const d = flat(p.x, p.z, x, z);
      if (d < r || (d < 2 && this.ticks - this.better > STUCK_JUMP)) {
        return undefined;
      }
      this.unstick(d);
      return { keys, yaw: toward(p.x, p.z, x, z), free: false, exact: true };
    };
    if (leg.k === 'go') {
      const run = go(
        leg.to[0],
        leg.to[1],
        leg.sprint ? 0.4 : 0.15,
        FORWARD | (leg.sprint ? SPRINT : 0),
      );
      // A route's runs are run to the letter: its lines keep to beams and ledges. A sprint dashes
      // where the roof is wide and no jump comes next, the carrier as his chasers do.
      if (run) {
        const next = this.steps[this.step + 1]?.leg;
        // The leg's own dash, at its first step, comes before the bot's.
        const first = !!leg.dash && f.k < 0 && p.ground;
        f.k = first ? 0 : f.k;
        const dash = first
          ? DASH
          : leg.sprint && next?.k !== 'leap'
            ? this.dash(this.world!, p, run.yaw, flat(p.x, p.z, ...leg.to) - LEG_ROOM)
            : 0;
        // A generated map's route run (Leg.rush) is run without a fight, as a run-up (the user,
        // 2026-12-16: generated conquest maps only; hand-made legs carry no rush).
        return { ...run, keys: run.keys | dash, free: !this.leapNext() && !leg.rush };
      }
      if (!p.ground) {
        return { keys: 0, yaw: p.yaw, free: false, exact: true };
      }
      return this.landed(p, leg);
    }
    if (leg.k === 'slide') {
      if (f.x0 === undefined) {
        const run = go(leg.from[0], leg.from[1], 0.4, FORWARD | SPRINT);
        if (run) {
          return run;
        }
        [f.x0, f.z0] = [p.x, p.z];
      }
      const d = flat(p.x, p.z, f.x0, f.z0!);
      const run = go(
        leg.to[0],
        leg.to[1],
        0.4,
        FORWARD | SPRINT | (d >= leg.c[0] && d <= leg.c[1] ? CROUCH : 0),
      );
      if (run) {
        return run;
      }
      return p.ground ? this.landed(p, leg) : { keys: 0, yaw: p.yaw, free: false, exact: true };
    }
    if (leg.k === 'hang') {
      const h = (f.hold ??= hold());
      if (h.off && p.ground) {
        return this.landed(p, leg);
      }
      if (!h.there) {
        this.unstick(flat(p.x, p.z, leg.at[0], leg.at[1]));
      }
      return { ...hanging(leg, h, p), free: false, exact: true };
    }
    if (leg.k === 'climb') {
      return this.scale(p, leg, f, go);
    }
    const keys = FORWARD | (leg.sprint ? SPRINT : 0);
    if (f.k < 0) {
      const yaw = toward(p.x, p.z, ...aim(leg, f));
      // Run off the edge past its take-off, a bot under an order jumps all the same (sure/).
      if (this.bidden && p.mode === MODE.AIR && flat(p.x, p.z, ...leg.at) < OFF) {
        f.k = 0;
        return { keys: keys | JUMP, yaw, free: false, exact: true };
      }
      const run = go(leg.at[0], leg.at[1], leg.land ? 1 : 0.2, keys);
      if (run) {
        return run;
      }
      // Still in a big drop's hard landing, or a roll's first ticks, which allow no jump: it waits.
      if (p.mode === MODE.HARD || (p.mode === MODE.ROLL && p.t < ROLL_LOCK)) {
        return { keys: 0, yaw, free: false, exact: true };
      }
      f.k = 0;
      return { keys: keys | JUMP, yaw, free: false, exact: true };
    }
    if (p.ground) {
      return this.landed(p, leg);
    }
    // The step first, then the look: a kick turns it from `via` to `to` on its own step.
    const m = airborne(leg, f, p);
    const n = m.n;
    const yaw = toward(p.x, p.z, ...aim(leg, f));
    const extra = (m.dash ? DASH : 0) | (m.jump ? JUMP : 0);
    // A body that jumps unlike the marine steers to come down on the point once the leg's dash and
    // double jump are spent: braked before them, a dash falls short of the far roof.
    const spent = n > Math.max(leg.dash ?? -1, leg.double ?? -1);
    if (spent && this.short(p, leg)) {
      return { keys: keys | JUMP, yaw, free: false, exact: true };
    }
    if (leg.land || (this.steer && spent && !leg.kicks)) {
      return {
        keys: this.alight(p, leg.to[0], leg.y, leg.to[1]) | (leg.land ? 0 : extra),
        yaw,
        free: false,
        exact: true,
      };
    }
    return {
      keys: keys | extra,
      yaw,
      free: false,
      exact: true,
    };
  }

  /**
   * A climb, the xeno's: to the wall's foot, then into the wall with the sprint held facing
   * the top (clingTo), up it (cling) and over (MODE.CLIMB). Off the wall or held at its foot too
   * long, the climb has failed: landed() makes it dearer and plans anew.
   */
  protected scale(
    p: PlayerState,
    leg: Extract<Leg, { k: 'climb' }>,
    f: Flight,
    go: (x: number, z: number, r: number, keys: number) => Move | undefined,
  ): Move {
    const up = {
      keys: FORWARD | SPRINT,
      yaw: toward(p.x, p.z, ...leg.to),
      free: false,
      exact: true,
    };
    if (p.mode === MODE.CLING || p.mode === MODE.CLIMB) {
      f.ran = true;
      f.still = p.y > (f.high ?? -Infinity) + 0.01 ? 0 : (f.still ?? 0) + 1;
      f.high = Math.max(f.high ?? -Infinity, p.y);
      // Under a roof it cannot pass, having overrun the foot and taken the wall's other face: it lets go.
      return p.mode === MODE.CLING && f.still > CLIMB_TRY
        ? { keys: CROUCH, yaw: up.yaw, free: false, exact: true }
        : up;
    }
    // Out of the water (portals(), nav/swim.ts): swum to, and pulled onto or climbed the same way.
    const afloat = p.mode === MODE.SWIM;
    if (f.k < 0) {
      const run = go(leg.at[0], leg.at[1], afloat ? 0.6 : 0.2, FORWARD | SPRINT);
      if (run) {
        return run;
      }
      f.k = 0;
    }
    if (p.ground && (f.ran || p.y > leg.y - 0.3 || ++f.k > CLIMB_TRY)) {
      return this.landed(p, leg);
    }
    if (afloat && (f.ran || ++f.k > SWIM_TRY)) {
      // Back in the water, or no way out where it swims: the link costs more, a new way.
      this.failed();
      this.goal = undefined;
      return { keys: 0, yaw: p.yaw, free: false, exact: true };
    }
    return p.ground || afloat ? up : { keys: 0, yaw: p.yaw, free: false, exact: true };
  }

  /**
   * FORWARD or BACK in the air to come down on (x, y, z) facing it: will the flight carry it past
   * the point, or short of it, by the time it is down at its height? 0 when it will land there.
   */
  protected alight(p: PlayerState, x: number, y: number, z: number): number {
    const d = flat(p.x, p.z, x, z);
    const v = (p.vx * (x - p.x) + p.vz * (z - p.z)) / (d || 1);
    const g = gravity(this.world!);
    const t = Math.max((p.vy + Math.sqrt(Math.max(p.vy ** 2 + 2 * g * (p.y - y), 0))) / g, 0.05);
    return v * t < d - 0.3 ? FORWARD : v * t > d + 0.3 ? BACK : 0;
  }

  /** Whether a sprint's jump falls short, over nothing to stand on: the second jump it has left saves it. */
  protected short(p: PlayerState, leg: Extract<Leg, { k: 'leap' }>): boolean {
    const w = this.world!;
    return (
      leg.sprint &&
      !leg.kicks &&
      p.mode === MODE.AIR &&
      p.vy < 0 &&
      p.y < leg.y - GRAB_MAX &&
      p.jumps > 0 &&
      !(p.held & JUMP) &&
      floorAt(w, p.x, p.z, p.y) < p.y - FALL_SAFE ** 2 / (2 * gravity(w))
    );
  }

  /**
   * The ticks of a roll the floor must hold for the bot to roll out of a big drop (rollSoon()): the
   * roll's first (ROLL_LOCK) when the take-off of one of the next two legs, a jump, lies straight
   * ahead along its way, as the roll jumps on from there; the whole roll otherwise.
   */
  protected rollRoom(p: PlayerState): number {
    const v = Math.hypot(p.vx, p.vz);
    const ahead = [1, 2].some(k => {
      const l = this.steps[this.step + k]?.leg;
      if (l?.k !== 'leap' || v < 0.1) {
        return false;
      }
      const [dx, dz] = [l.at[0] - p.x, l.at[1] - p.z];
      const d = Math.hypot(dx, dz);
      return d < SPRINT_SPEED * ROLL_TICKS * DT && (dx * p.vx + dz * p.vz) / (d * v) > 0.9;
    });
    return ahead ? ROLL_LOCK : ROLL_TICKS;
  }

  /** Whether the edge after this one is a jump that wants the run-up of this one. */
  protected leapNext(): boolean {
    const l = this.steps[this.step + 1]?.leg;
    return l?.k === 'leap' && l.sprint;
  }

  /** The link it flies costs more for the rest of the room's life; not under an order (sure/). */
  protected failed(): void {
    const e = this.steps[this.step]?.edge;
    if (e && !this.bidden) {
      e.fails = (e.fails ?? 0) + 1;
    }
  }

  /** Where its way means it to come down from the air, for the sure jumps (sure/); none without a way. */
  public comesDown(): Landing | undefined {
    const s = this.goal && this.steps[this.step];
    if (!s) {
      return undefined;
    }
    const { leg, to } = s;
    const f = this.flight;
    // Off the edge past its take-off: it jumps at its next step (fly()).
    if (leg?.k === 'leap' && flat(this.last[0], this.last[2], ...leg.at) < OFF) {
      if (!f || f.k < 0) {
        return { to, leg: true, busy: true };
      }
    }
    // The run-up to a jump, the foot of a climb: a walk, back to the floor it left.
    if (!leg || leg.k === 'climb' || (leg.k === 'leap' && !(f && f.k >= 0))) {
      return leg ? undefined : { to, leg: false, busy: false };
    }
    if (leg.k === 'hang') {
      return { to, leg: true, busy: (f?.hold?.hung ?? -1) < 0 };
    }
    if (leg.k !== 'leap' || !f) {
      return { to, leg: true, busy: false };
    }
    const last = Math.max(leg.dash ?? -1, leg.double ?? -1);
    const n = leg.kicks
      ? f.kicked < leg.kicks.length
        ? -1
        : f.k - f.last
      : leg.run
        ? f.ended < 0
          ? -1
          : f.k - f.ended
        : f.k;
    return { to, leg: true, busy: n < 0 || n <= last };
  }

  /** A leg is over: on to the next on its roof, else a new way from where the bot came down. */
  protected landed(p: PlayerState, leg: Leg): Move {
    if (Math.abs(p.y - leg.y) > 0.3) {
      // Came down elsewhere: the link costs more for the rest of the room's life.
      this.failed();
      this.goal = undefined;
      return { keys: 0, yaw: p.yaw, free: false, exact: true };
    }
    this.next();
    return this.pilot(p);
  }
}
