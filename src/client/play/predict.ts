// Client prediction and interpolation: no DOM, unit-tested.
// The own player runs ahead of the host: each local step applies the input with the shared
// physics and keeps it until the host acks it. On a snapshot the own player is reset to the
// host's state and the unacked inputs are replayed on top. Other players are drawn
// INTERP_DELAY in the past, interpolated between the two snapshots around that time, on the host's
// timeline (clock.ts): the snapshots' ticks, not the jittered times they arrived at.
// A rover the own player drives is predicted with him: ride() per input, as the host runs it. The
// other rovers are interpolated like the other players, and a rider is drawn on the seat of his.
// The rovers his steps meet (the bodies he walks into, the fleet the predicted ones stop on) are
// the latest snapshot's, with the predicted ones in their place: exact while they stand still.
// So are the other players he bumps into (physics/crowd.ts).
// A body a landing barge carries (assault/) is placed from the round's clock, as the host places it:
// the snapshot's round tick, plus one a pending input (the host applies one a tick).
// A bump (tackle.ts) is the host's, on the enemies as the own player drew them at the input's view
// tick; his own brake is predicted on the same drawn enemies, so the hit does not snap him back.
import { INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { FFA } from '../../shared/deathmatch';
import { step } from '../../shared/gun';
import { officerKit } from '../../shared/assassination';
import { RUN_TICKS, aboardAt, bargeSpot, carry, phaseOf } from '../../shared/assault';
import { man } from '../../shared/assault/gun';
import type { GunHeat } from '../../shared/assault/gun';
import { kitOf } from '../../shared/kit';
import { TAU, norm, respawn } from '../../shared/physics';
import { crowd } from '../../shared/physics/crowd';
import { onWire } from '../../shared/protocol/input';
import { drive } from '../../shared/rover/drive';
import { park } from '../../shared/rover/park';
import { ride, seat } from '../../shared/rover/seats';
import { skid, solid } from '../../shared/rover/geometry';
import { brake, bumpable, ramming, reaches } from '../../shared/tackle';
import { EV, MODE, NOBODY } from '../../shared/types';
import type { Input, PlayerState, Rover, SnapPlayer, Snapshot } from '../../shared/types';
import type { World } from '../../shared/world';
import { easeBow } from '../ninja/eased';
import { createHostClock } from './clock';

export interface Predictor {
  /**
   * The own player id and team, from the roster. Snapshots before it are only used for the others.
   * The team picks the spawn a fall puts the player back at, the role (ROLE) the kit of the steps,
   * and in a ranked room (World.ranked, conquest) the rank too (1 when not given, as the host reads
   * a join without one) and his region bonuses (`perks`, PlayerInfo.perks); elsewhere both are
   * ignored, as the host ignores them. `officer`: he is assassination's officer, whose kit has
   * more health (officerKit()), as the host's Room.kit().
   */
  you(
    id: number,
    team?: number,
    role?: number,
    teams?: ReadonlyMap<number, number>,
    rank?: number,
    perks?: readonly string[],
    officer?: boolean,
  ): void;
  /**
   * One local step: gives the input the next seq, rounds its yaw and pitch to the wire, moves the
   * own player with it, keeps it for replay, and returns it for the caller to send (the very
   * values predicted with, which the host reads back). Until the own player is known (no snapshot
   * shows it yet) it only numbers and keeps the input: the first snapshot replays it.
   * With `now` (ms, performance.now()) the input carries the view tick, unless a displayed tick is supplied.
   */
  step(i: Omit<Input, 'seq' | 'view'>, now?: number, displayed?: number): Input;
  /** A decoded snapshot, received at `now` (ms, performance.now()). */
  snapshot(s: Snapshot, now: number): void;
  /**
   * The local time (ms) the last snapshot is drawn as received at: its host time on the smoothed
   * host clock, free of the network's jitter. For what is drawn INTERP_DELAY behind like the others.
   */
  stamp(): number;
  /**
   * What happened in the own player's live steps since the last call: the EV bits of every one of
   * them or-ed together, and the fastest landing. In deathmatch and for the
   * landing's defenders a respawn is the snapshot's. Replays after a snapshot do not count: a move is
   * reported once, when it is first predicted. For the camera, the body and the sounds.
   */
  events(): { ev: number; fall: number };
  /**
   * The own player, eased between the state before and after the last step by alpha in [0, 1]
   * (the share of a step elapsed since it), so the camera moves smoothly at any frame rate.
   * Undefined until a snapshot shows the own player. Seated, his body is on the seat of the rover
   * as rovers() draws it on the same frame: the predicted one at the wheel, the interpolated one
   * beside it (at the time of the last step plus alpha of a step).
   */
  me(alpha: number): PlayerState | undefined;
  /** The own player for drawing, previewing the next step without changing prediction or inputs. */
  view(alpha: number, input: Omit<Input, 'seq' | 'view'>): PlayerState | undefined;
  /** The other players at the host time of `now`, less INTERP_DELAY; a player missing from the latest snapshot is gone. */
  others(now: number): PlayerState[];
  viewTick(now: number): number | undefined;
  piloting(): boolean;
  /**
   * The map's rovers, in the order of WorldDef.rovers: the one the own player drives predicted and
   * eased by alpha like me(), the others at now - INTERP_DELAY. Empty on a map without rovers.
   * The one he has just left rolls on as predicted until the snapshots' one, which rolls the same
   * way a lag behind, has caught up with it.
   */
  rovers(now: number, alpha: number): Rover[];
  /**
   * The landing's round tick the barges are drawn at (assault/), fractional: while a barge carries
   * the own player his own, eased by the last alpha me() took, else the others' at now -
   * INTERP_DELAY. Undefined outside the landing.
   */
  landing(now: number): number | undefined;
  /** The rover the own player is seated in (its index) and his seat (0 the driver's), or undefined on foot. */
  riding(): { rover: number; seat: 0 | 1 } | undefined;
  /** The bunker whose gun the own player holds (its index) and the gun's predicted heat, or undefined. */
  gunning(): { k: number; heat: number; hot: boolean } | undefined;
  /**
   * The own player played by the host (`on`: a tactics hero his squad's bot plays): me() draws him
   * from the snapshots as others() does, and step() keeps nothing. Off, the prediction starts
   * afresh from the last snapshot, the next one replaying the inputs since.
   */
  follow(on: boolean): void;
}

/** Unacked inputs kept at most (2 s at 60 Hz): a stalled host does not grow the list. */
const MAX_PENDING = 120;
/** Snapshots kept for interpolation (about 0.5 s at 30 Hz). */
const MAX_SNAPS = 16;
/**
 * A rover the own player got out of is drawn as predicted, rolling on, until the snapshots' one is
 * within GHOST_NEAR m of it or GHOST_MS have passed. One that will not get there (the host took
 * him off the wheel, someone else drives it now, it blew up) is eased to the snapshots' over
 * ROVER_BLEND ms.
 */
export const ROVER_BLEND = 300;
const GHOST_MS = 4000;
const GHOST_NEAR = 0.05;
const STEP = 1000 / TICK_HZ;

type Point = { x: number; y: number; z: number };

/** A copy of the player without the ack and the tackler a snapshot adds. */
const state = (s: SnapPlayer | PlayerState): PlayerState => {
  const p: PlayerState & { ack?: number; by?: number } = { ...s };
  delete p.ack;
  delete p.by;
  return p;
};

/** The point a share t of the way from a to b. */
const mid = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/** The angle a share t of the way from a to b along the shortest arc. */
const turn = (a: number, b: number, t: number): number =>
  norm(a + (((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * t);

/** Whether the host's ack covers seq, on the u16 circle: seq is at most half a turn behind it. */
const acked = (seq: number, ack: number): boolean => ((ack - seq) & 0xffff) < 0x8000;

/** The place and the yaw, a to b by t, the yaw along the shortest arc. */
const between = (a: PlayerState, b: PlayerState, t: number) => ({
  ...mid(a, b, t),
  yaw: turn(a.yaw, b.yaw, t),
});
/**
 * a to b by t, positions and pitch linearly, yaw along the shortest arc; the bow's draw and nock
 * eased for display (easeBow()).
 */
const lerp = (a: PlayerState, b: PlayerState, t: number): PlayerState => ({
  ...b,
  // A survival zombie starts to rise where its victim's body lies, at once: no way there from the
  // lair its crawler waited in.
  ...(b.rise && !a.rise ? { x: b.x, y: b.y, z: b.z, yaw: b.yaw } : between(a, b, t)),
  ...easeBow(a, b, t),
  pitch: a.pitch + (b.pitch - a.pitch) * t,
});

/**
 * The rover a share t of the way from a to b: b itself from 1 on, the seats and the damage b's. A
 * wreck parked afresh is not drawn on the way back to its spawn.
 */
const mix = (a: Rover, b: Rover, t: number): Rover => {
  const out = { ...b };
  if (t < 1 && !(a.wreck && !b.wreck)) {
    for (const k of 'x y z vx vy vz pitch roll wy wp wr steer'.split(' ') as 'x'[]) {
      out[k] = a[k] + (b[k] - a[k]) * t;
    }
    out.yaw = turn(a.yaw, b.yaw, t);
  }
  return out;
};

/**
 * `fog`: the room leaves out of each snapshot the enemies the own team does not see (a tactics
 * match, shared/room/view.ts). A player missing then is hidden, not gone: he is drawn only while
 * the snapshot after the drawn time shows him, from its spot when the one before did not, so that
 * one coming out of the fog never slides from where he was last seen nor jumps back in time.
 */
export const createPredictor = (world: World, { fog = false } = {}): Predictor => {
  let id: number | undefined;
  let team = 0;
  /** The rank the kit is built at: a ranked room's alone (World.ranked), as the host's Room.kit(). */
  const ranked = (rank = 1) => (world.ranked ? rank : undefined);
  let kit = kitOf(undefined, world.def, ranked());
  /** Every player's team, from the roster: who is an enemy to bump. */
  let teams: ReadonlyMap<number, number> = new Map();
  /** The enemies each pending input was made against, as drawn at its view tick (bumped()). */
  const drawn = new WeakMap<Input, PlayerState[]>();
  let seq = 0;
  let pending: Input[] = [];
  /** The own player after the last step, and before it. */
  let own: PlayerState | undefined;
  let prev: PlayerState | undefined;
  /** The snapshots kept, each at its host time `t` (ms, clock.ts). */
  const snaps: { t: number; s: Snapshot }[] = [];
  const host = createHostClock();
  let ev = 0;
  let fall = 0;
  /** The match is on (the last snapshot): the gun works. */
  let armed = true;
  /** The rover the own player drives, after the last step and before it, and its index. */
  let car: Rover | undefined;
  let carPrev: Rover | undefined;
  let carK = 0;
  /** The rover he has just left, coasting on as predicted, and when he left it. */
  let ghost: { k: number; r: Rover; prev: Rover; t: number; end?: number } | undefined;
  /**
   * The barge that carries the own player (assault/): its lane, his slot, and the round's tick of
   * his last step. Undefined on his own feet.
   */
  let boat: { lane: number; slot: number; t: number } | undefined;
  /**
   * The bunker's gun the own player holds (assault/gun.ts): its index and its heat, reset from each
   * snapshot and replayed with his inputs, as the host runs them. Undefined off a gun.
   */
  let post: { k: number; g: GunHeat } | undefined;
  /** The share of a step me() last eased the own player by: the own barge's clock goes with it. */
  let eased = 0;
  /** The time of the last step, or of the last snapshot when steps carry none. */
  let clock = 0;
  let timed = false;
  let following = false;

  /**
   * The map's rovers as the own steps meet them: the latest snapshot's, the predicted ones instead.
   * A wreck is the host's: where the snapshot has it, not where the ghost rolls, but for the
   * ghost's own roll (`rolling`), which must find itself in the list.
   */
  const fleet = (rolling = false): Rover[] =>
    (snaps.at(-1)?.s.rovers ?? []).map((r, k) =>
      car && k === carK ? car : ghost?.k === k && (rolling || !r.wreck) ? ghost.r : r,
    );

  /**
   * What a step of `p` on foot meets: the rovers' bodies, and the other players where the latest
   * snapshot has them (soft: crowd.ts), exact against the host's while they stand still.
   */
  const solids = (p: PlayerState) => [
    ...solid(fleet(), p),
    ...crowd(snaps.at(-1)?.s.players ?? [], p),
  ];

  /** One input of the own player, as the host applies it: at the wheel the rover's step, else his own. */
  const advance = (i: Input): void => {
    const lanes = world.def.assault?.barges;
    const seat = post && !own!.down ? world.def.assault?.bunkers[post.k]?.gun : undefined;
    if (post && seat) {
      // At a bunker's gun: his look aims it, FIRE heats it, USE gets him off where he stands.
      if (man(own!, i, seat, post.g, armed) === 'out') {
        post = undefined;
      }
    } else if (boat && lanes) {
      // On a barge: his look alone, the body on its slot at the next tick; grounded, his own again.
      const ticks = phaseOf(++boat.t);
      carry(own!, i, lanes[boat.lane], boat.slot, ticks);
      if (ticks >= RUN_TICKS) {
        boat = undefined;
      }
    } else if (car && own!.mode === MODE.RIDE && car.driver === id) {
      if (ride(own!, car, i, world, team, fleet())) {
        // Under the kill floor: the host puts him at a spawn and parks the rover.
        if (car.driver === id) {
          respawn(own!, world, team, kit);
        }
        car = park(world)[carK];
      }
    } else {
      step(own!, i, world, team, armed, solids(own!), kit);
      // The host's bump after the step (Room.tackle()): his side of it, the brake.
      if (!kit.xeno && ramming(own!) && drawn.get(i)?.some(s => reaches(own!, s))) {
        brake(own!);
      }
    }
  };
  const driving = (): boolean => !!car && own?.mode === MODE.RIDE && car.driver === id;
  /** The predicted rover is his no more: it coasts on as a ghost from `t`, eased out from `end` if given. */
  const drop = (t: number, end?: number): void => {
    if (car && !driving()) {
      ghost = { k: carK, r: car, prev: carPrev ?? car, t, end };
      car = carPrev = undefined;
    }
  };

  /**
   * The snapshots around the time the others are drawn at, and how far between them (0 to 1). The
   * newest one at or before it, and the next; before the first one or after the last, both are
   * the same snapshot.
   */
  const around = (now: number) => {
    const t = host.host(now) - INTERP_DELAY;
    let k = 0;
    while (k + 1 < snaps.length && snaps[k + 1].t <= t) {
      k++;
    }
    const a = snaps[k];
    const b = snaps[k + 1] ?? a;
    return { a, b, u: b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0 };
  };

  /** The host tick the others are drawn at, fractional, in [0, 65536). */
  const view = (now: number): number | undefined => {
    if (!snaps.length) {
      return undefined;
    }
    const { a, b, u } = around(now);
    return (a.s.tick + ((b.s.tick - a.s.tick) & 0xffff) * u) % 0x10000;
  };

  /**
   * The enemies who can take a bump as drawn at the host tick `tick` (an input's view): between
   * the newest snapshot at or before it and the next, as others() draws them.
   */
  const foesAt = (tick: number): PlayerState[] => {
    const last = snaps.at(-1);
    if (!last) {
      return [];
    }
    const since = (s: Snapshot) => (((tick - s.tick) % 0x10000) + 0x10000) % 0x10000;
    let k = 0;
    while (k + 1 < snaps.length && since(snaps[k + 1].s) < 0x8000) {
      k++;
    }
    const [a, b] = [snaps[k].s, (snaps[k + 1] ?? snaps[k]).s];
    const span = (b.tick - a.tick) & 0xffff;
    const u = span ? Math.max(0, Math.min(1, since(a) / span)) : 0;
    return last.s.players
      .filter(p => p.id !== id && teams.has(p.id) && teams.get(p.id) !== team)
      .map(p => {
        const pa = a.players.find(q => q.id === p.id);
        const pb = b.players.find(q => q.id === p.id);
        return pa && pb ? lerp(state(pa), state(pb), u) : state(pb ?? pa ?? p);
      })
      .filter(bumpable);
  };

  const others = (now: number): PlayerState[] => {
    const last = snaps.at(-1);
    if (!last) {
      return [];
    }
    const { a, b, u } = around(now);
    // Aboard, the own barge runs on his clock: the others it carries ride on it, on their slots.
    const def = world.def.assault;
    const on = boat && def && b.s.assault ? b.s.assault.t : undefined;
    return (fog ? b : last).s.players
      .filter(p => p.id !== id)
      .map(p => {
        const pa = a.s.players.find(q => q.id === p.id);
        const pb = b.s.players.find(q => q.id === p.id);
        const drawn = pa && pb ? lerp(state(pa), state(pb), u) : state(pb ?? pa ?? p);
        const at = on !== undefined && pb ? aboardAt(def!, pb, on) : undefined;
        if (at && boat) {
          const ticks = phaseOf(Math.max(0, boat.t - 1 + eased));
          Object.assign(drawn, bargeSpot(def!.barges[at[0]], at[1], ticks));
        }
        return drawn;
      });
  };

  const rovers = (now: number, alpha: number): Rover[] => {
    const last = snaps.at(-1);
    if (!last?.s.rovers) {
      return [];
    }
    const { a, b, u } = around(now);
    const t = Math.max(0, Math.min(1, alpha));
    return last.s.rovers.map((r, k) => {
      if (car && carPrev && k === carK) {
        return mix(carPrev, car, t);
      }
      const [ra, rb] = [a.s.rovers?.[k], b.s.rovers?.[k]];
      const drawn = ra && rb ? mix(ra, rb, u) : { ...(rb ?? ra ?? r) };
      if (ghost?.k !== k) {
        return drawn;
      }
      const g = mix(ghost.prev, ghost.r, t);
      if (ghost.end === undefined) {
        const near = (g.x - drawn.x) ** 2 + (g.y - drawn.y) ** 2 + (g.z - drawn.z) ** 2;
        if (near < GHOST_NEAR ** 2) {
          ghost = undefined;
          return drawn;
        }
        // A wreck is the host's: it lies where the snapshots have it.
        if (
          !drawn.wreck &&
          (drawn.driver === NOBODY || drawn.driver === id) &&
          now - ghost.t < GHOST_MS
        ) {
          return { ...g, driver: NOBODY, rider: drawn.rider, hp: drawn.hp };
        }
        ghost.end = now;
      }
      const w = (now - ghost.end) / ROVER_BLEND;
      if (w >= 1) {
        ghost = undefined;
      }
      return mix(g, drawn, Math.max(0, w));
    });
  };

  const riding = (): { rover: number; seat: 0 | 1 } | undefined => {
    if (own?.mode !== MODE.RIDE) {
      return undefined;
    }
    if (driving()) {
      return { rover: carK, seat: 0 };
    }
    const k = snaps.at(-1)?.s.rovers?.findIndex(r => r.rider === id) ?? -1;
    return k < 0 ? undefined : { rover: k, seat: 1 };
  };

  /** The own player as the snapshots have him at `now`, as others() draws the others (follow()). */
  const self = (now: number): PlayerState | undefined => {
    const { a, b, u } = around(now);
    const [pa, pb] = [a, b].map(n => n.s.players.find(p => p.id === id));
    return pa && pb ? lerp(state(pa), state(pb), u) : own;
  };

  const me = (alpha: number): PlayerState | undefined => {
    if (!own || !prev) {
      return undefined;
    }
    const t = Math.max(0, Math.min(1, alpha));
    if (following) {
      return self(clock + t * STEP);
    }
    eased = t;
    const p = lerp(prev, own, t);
    const at = riding();
    const r = at && rovers(clock + t * STEP, t)[at.rover];
    if (at && r && prev.mode === MODE.RIDE) {
      seat(p, r, at.seat);
    }
    return p;
  };

  return {
    you: (n, t = 0, role, all = new Map(), rank, perks, officer = false) => {
      // In a ranked room the kit at his rank and bonuses, as the host's: his health, the weapons and
      // armour of a respawn, and its time. The officer's has more health (assassination/).
      const own = kitOf(role, world.def, ranked(rank), perks);
      [id, team, kit, teams] = [n, t, officer ? officerKit(own) : own, all];
    },

    step: (i, now, displayed = now === undefined ? undefined : view(now)) => {
      const input = onWire({ ...i, seq, view: displayed });
      if (following) {
        [clock, timed] = [now ?? clock, timed || now !== undefined];
        return input;
      }
      seq = (seq + 1) & 0xffff;
      pending.push(input);
      if (input.view !== undefined) {
        drawn.set(input, foesAt(input.view));
      }
      if (pending.length > MAX_PENDING) {
        pending.shift();
      }
      [clock, timed] = [now ?? clock, timed || now !== undefined];
      if (ghost) {
        // The rover he left rolls on with nobody at the wheel, as the host's tick rolls it.
        ghost.prev = { ...ghost.r };
        // Blown up, says the host: it skids as the host's wreck does, and stops about where it lies.
        if (snaps.at(-1)?.s.rovers?.[ghost.k]?.wreck) {
          skid(ghost.r);
        }
        drive(ghost.r, undefined, world, fleet(true));
      }
      if (own) {
        prev = state(own);
        carPrev = car && { ...car };
        advance(input);
        drop(clock);
        ev |= own.ev;
        fall = Math.max(fall, own.fall);
      }
      return input;
    },

    snapshot: (s, now) => {
      snaps.push({ t: host.sample(s.tick, now), s });
      if (snaps.length > MAX_SNAPS) {
        snaps.shift();
      }
      const me = s.players.find(p => p.id === id);
      if (!me) {
        return;
      }
      clock = timed ? clock : now;
      armed = !s.over;
      pending = pending.filter(i => !acked(i.seq, me.ack));
      const [was, wasK] = [car, carK];
      // In deathmatch the host puts him back (gun.ts step()), as he does the landing's defenders: a
      // respawn no live step predicts.
      const hosted = team >= FFA || (!!s.assault && s.assault.attack !== team);
      if (hosted && own?.down && !me.down) {
        ev |= EV.RESPAWN;
      }
      own = state(me);
      prev = state(own);
      // A barge carries him when the host has him on a slot at the snapshot's round tick.
      const on =
        s.assault && world.def.assault ? aboardAt(world.def.assault, own, s.assault.t) : undefined;
      boat = on && { lane: on[0], slot: on[1], t: s.assault!.t };
      // A gun he holds, as the host's tick left it: its heat replayed with his inputs.
      const gk = s.assault?.bunkers.findIndex(b => b.gunner === id) ?? -1;
      const gun = s.assault?.bunkers[gk];
      post = gun && { k: gk, g: { by: id!, heat: gun.heat, hot: gun.hot } };
      // The rover he drives is reset with him and replayed with him.
      carK = s.rovers?.findIndex(r => r.driver === id) ?? -1;
      car = me.mode === MODE.RIDE && carK >= 0 ? { ...s.rovers![carK] } : undefined;
      carPrev = car && { ...car };
      pending.forEach((i, k) => {
        if (k === pending.length - 1) {
          prev = state(own!);
          carPrev = car && { ...car };
        }
        advance(i);
      });
      if (!driving()) {
        // Off the wheel in the replay as in the live step that made the ghost; or the host took
        // him off it, and the rover he was predicting is the ghost.
        if (was && !ghost) {
          [car, carPrev, carK] = [was, was, wasK];
          drop(clock, clock);
        }
        car = carPrev = undefined;
      } else {
        ghost = undefined;
      }
    },

    stamp: () => (snaps.at(-1)?.t ?? 0) - host.host(0),

    events: () => {
      const out = { ev, fall };
      ev = fall = 0;
      return out;
    },

    me,

    view: (alpha, input) => {
      if (!own || !prev) {
        return undefined;
      }
      // Vehicle seats, knockdowns and locked animations keep their established interpolation.
      if (following || own.mode === MODE.RIDE || own.down || own.lock || boat || post) {
        return me(alpha);
      }
      const future = state(own);
      step(future, onWire({ ...input, seq }), world, team, armed, solids(future), kit);
      // A respawn is a teleport, not a path for the camera to interpolate across the map.
      if (future.ev & EV.RESPAWN) {
        return state(own);
      }
      const t = Math.max(0, Math.min(1, alpha));
      return { ...own, ...mid(own, future, t), ...easeBow(own, future, t) };
    },

    others,
    landing: now => {
      if (boat) {
        return Math.max(0, boat.t - 1 + eased);
      }
      if (!snaps.at(-1)?.s.assault) {
        return undefined;
      }
      const { a, b, u } = around(now);
      const [ta, tb] = [a.s.assault?.t, b.s.assault?.t];
      if (ta === undefined || tb === undefined) {
        return ta ?? tb;
      }
      // A new round between the two snapshots: the later one's clock.
      return tb >= ta ? ta + (tb - ta) * u : tb;
    },
    viewTick: view,
    piloting: () => driving() && !!car?.ship,
    rovers,
    riding,
    gunning: () => post && { k: post.k, heat: post.g.heat, hot: post.g.hot },
    follow: on => {
      [following, pending] = [on, on === following ? pending : []];
    },
  };
};
