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
// On a landing barge (assault/barge.ts) his steps are on its deck, at the round's clock: the
// snapshot's round tick, plus one a pending input (the host applies one a tick). It is drawn under
// him at a clock free of the jitter (tide.ts).
// Kazehime's gusts and updrafts (boss/kaze/wind.ts) move him after his step, on her exact clock: the snapshot's,
// plus one a pending input.
// A bump (tackle.ts) is the host's, on the enemies as the own player drew them at the input's view
// tick; his own brake is predicted on the same drawn enemies, so the hit does not snap him back.
import { INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { FFA } from '../../shared/deathmatch';
import { STRIKE, step } from '../../shared/gun';
import type { Strike } from '../../shared/gun/strike';
import { batter, swingAt, takeWeak } from '../../shared/weak';
import type { WeakState } from '../../shared/weak/state';
import { officerKit } from '../../shared/assassination';
import { bargeOff, bargeSpeed } from '../../shared/assault';
import { aboardAt, carry, sail, shoreWorld } from '../../shared/assault/barge';
import { gunsOf, man } from '../../shared/assault/gun';
import type { GunHeat } from '../../shared/assault/gun';
import { lairOf } from '../../shared/boss';
import { grasp, heldBy } from '../../shared/boss/jarl/grasp';
import { bossIn } from '../../shared/boss/kinds';
import { blow, passed } from '../../shared/boss/kaze/wind';
import type { Wind } from '../../shared/boss/kaze/wind';
import { ward, warded } from '../../shared/boss/ward';
import { filmed } from '../../shared/boss/wave';
import { poolsAt } from '../../shared/infiltration/pools';
import type { Pool } from '../../shared/infiltration/pools';
import { kitOf } from '../../shared/kit';
import { playerKit } from '../../shared/caves/kit';
import { buffet, comes, settle } from '../../shared/caves/land';
import { eggsOf, frozen, gatesOf, takeCaves } from '../../shared/caves/state';
import { respawn, sink } from '../../shared/physics';
import { crowd } from '../../shared/physics/crowd';
import { onWire } from '../../shared/protocol/input';
import { drive } from '../../shared/rover/drive';
import { park } from '../../shared/rover/park';
import { ride, seat } from '../../shared/rover/seats';
import { vacant } from '../../shared/rover/vacant';
import { skid, solid } from '../../shared/rover/geometry';
import { brake, bumpable, ramming, reaches } from '../../shared/tackle';
import { EV, MODE, NOBODY } from '../../shared/types';
import type { Input, PlayerState, Rover, Snapshot } from '../../shared/types';
import type { World } from '../../shared/world';
import { easeBow } from '../ninja/eased';
import { createHostClock } from './clock';
import { lerp, mid, mix, state } from './ease';
import type { Predictor } from './predictor';
import { createTide } from './tide';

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

const NO_WEAK: readonly WeakState[] = [];

/** Whether the host's ack covers seq, on the u16 circle: seq is at most half a turn behind it. */
const acked = (seq: number, ack: number): boolean => ((ack - seq) & 0xffff) < 0x8000;

/**
 * `fog`: the room leaves out of each snapshot the enemies the own team does not see (a tactics
 * match, shared/room/view.ts). A player missing then is hidden, not gone: he is drawn only while
 * the snapshot after the drawn time shows him, from its spot when the one before did not, so that
 * one coming out of the fog never slides from where he was last seen nor jumps back in time.
 * `map`: the map's key, for the Dictator's places on it.
 */
export const createPredictor = (
  world: World,
  { fog = false, map }: { fog?: boolean; map?: string } = {},
): Predictor => {
  /** Where the Dictator's shell stands (boss/ward.ts). */
  const { arena } = lairOf(map, world.def);
  /** Kazehime's places: her wind keeps a body on her floor (boss/kaze/wind.ts). */
  const altar = lairOf(map, world.def, 'kazehime');
  /** Her wind at the own steps: the last snapshot's, a tick older with each pending input, as the host's. */
  let wind: Wind | undefined;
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
  /** The landing's clock at the own steps, and the one his barge is drawn at. */
  const tide = createTide(world.def.assault);
  /**
   * The bunker's gun the own player holds (assault/gun.ts): its index and its heat, reset from each
   * snapshot and replayed with his inputs, as the host runs them. Undefined off a gun.
   */
  let post: { k: number; g: GunHeat } | undefined;
  /** The share of a step view() last drew the own player at: the barges are drawn at it too. */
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
    ...gatesOf(world.caves),
    ...crowd(snaps.at(-1)?.s.players ?? [], p, q => teams.has(q) && teams.get(q) !== team),
  ];

  /** One input of `p` on foot, as the host applies it: on a running barge's deck, else in the map. What it struck (STRIKE). */
  const walk = (p: PlayerState, i: Input): Strike => {
    const [def, t, last] = [world.def.assault, tide.t, snaps.at(-1)?.s];
    // Held up by the Jarl, as the host holds him (room/boss/jarl/grab.ts).
    const held = !p.down && heldBy(last?.boss, id);
    if (held) {
      grasp(p, i, held);
      return STRIKE.NONE;
    }
    const on = def && t !== undefined ? aboardAt(def, tide.lanes, p, t) : undefined;
    if (on) {
      const at = (last?.assault?.t ?? t!) - tide.lanes[on.k].start;
      sail(p, i, world, on, last?.players ?? [], at, kit);
      return STRIKE.NONE;
    } else {
      const { x, z } = p;
      const struck = step(p, i, shoreWorld(world, tide.lanes, t), team, armed, solids(p), kit);
      buffet(p, world.caves, x, z);
      if (last?.boss && warded(last.boss)) {
        ward(p, arena, x, z);
      }
      if (wind && armed) {
        blow(world, altar, p, wind);
      }
      return struck;
    }
  };
  /** The host's tick after an input: the barges go on, unless the match is over. */
  const pass = (p: PlayerState): void => {
    if (tide.t !== undefined && armed) {
      carry(world, tide.lanes, p, tide.t);
    }
  };

  /** Whether a cinematic holds the world still, the caves' or the Jarl's. */
  const still = (): boolean => frozen(world.caves) || filmed(snaps.at(-1)?.s.boss);

  /** One input of the own player, as the host applies it: at the wheel the rover's step, else his own. */
  const advance = (i: Input): void => {
    if (still()) {
      // A cinematic plays: the host moves nobody (room/caves.ts watching(), room/boss/intro.ts watches()).
      return;
    }
    const seat =
      post && !own!.down ? world.def.assault && gunsOf(world.def.assault)[post.k]?.gun : undefined;
    if (post && seat) {
      // At one of the landing's guns: his look aims it, FIRE heats it, USE gets him off where he stands.
      if (man(own!, i, seat, post.g, armed) === 'out') {
        post = undefined;
      }
    } else if (car && own!.mode === MODE.RIDE && car.driver === id) {
      if (ride(own!, car, i, world, team, fleet())) {
        // Under the kill floor: the host puts him at a spawn and parks the rover.
        if (car.driver === id) {
          if (world.camps) {
            // Capture the flag's: he lies there, and the host brings him back.
            sink(own!, world);
          } else {
            respawn(own!, world, team, kit);
          }
        }
        car = park(world)[carK];
      }
    } else {
      const up = !own!.down;
      // His blow on a weak spot, as the host's bash() (room/weak.ts): what it opens, his next step goes through.
      // The caves' eggs are the host's alone to hurt (room/caves/eggs.ts).
      if (walk(own!, i) === STRIKE.CUT && world.weak && !world.caves && up && !own!.down && armed) {
        const k = swingAt(world, own!, kit);
        if (k >= 0) {
          batter(world, k);
        }
      }
      // The host's bump after the step (Room.tackle()): his side of it, the brake.
      if (!kit.xeno && ramming(own!) && drawn.get(i)?.some(s => reaches(own!, s))) {
        brake(own!);
      }
    }
    pass(own!);
    if (armed) {
      tide.next();
      wind = wind && passed(wind);
      comes(world);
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

  /** The landing's tick the barges are drawn at: the snapshots', or his own while one carries him. */
  const landing = (now: number): number | undefined => {
    if (!snaps.at(-1)?.s.assault) {
      return undefined;
    }
    const { a, b, u } = around(now);
    const [ta, tb] = [a.s.assault?.t, b.s.assault?.t];
    if (ta === undefined || tb === undefined) {
      return ta ?? tb;
    }
    // A new round between the two snapshots: the later one's clock.
    const seen = tb >= ta ? ta + (tb - ta) * u : tb;
    return following ? seen : tide.drawn(seen, eased);
  };

  const lamps = (now: number): Pool[] => {
    if (!snaps.at(-1)?.s.sneak) {
      return [];
    }
    const { a, b, u } = around(now);
    return poolsAt(world.def.fort, a.s.sneak, b.s.sneak, u);
  };

  const others = (now: number): PlayerState[] => {
    const last = snaps.at(-1);
    if (!last) {
      return [];
    }
    const { a, b, u } = around(now);
    // Who a barge carries rides on it as it is drawn (landing()): eased on its deck, not in the sea.
    const def = world.def.assault;
    const [ta, tb] = [a.s.assault?.t, b.s.assault?.t];
    const at = def && tb !== undefined ? landing(now) : undefined;
    return (fog ? b : last).s.players
      .filter(p => p.id !== id)
      .map(p => {
        const pa = a.s.players.find(q => q.id === p.id);
        const pb = b.s.players.find(q => q.id === p.id);
        const drawn = pa && pb ? lerp(state(pa), state(pb), u) : state(pb ?? pa ?? p);
        if (at !== undefined && pb) {
          const { lanes } = tide;
          const la = pa && aboardAt(def!, lanes, pa, ta ?? -1);
          const lb = aboardAt(def!, lanes, pb, tb!);
          const on = lb ?? la;
          if (on) {
            const { lane, k } = on;
            const since = (t: number) => t - lanes[k].start;
            // On the deck where the two snapshots have him (just boarded, the later), the deck where it is drawn.
            const [ax, az] = bargeOff(lane, since(la ? ta! : tb!));
            const [bx, bz] = bargeOff(lane, since(tb!));
            const [ox, oz] = bargeOff(lane, since(at));
            const from = la ? pa! : pb;
            drawn.x = (from.x - ax) * (1 - u) + (pb.x - bx) * u + ox;
            drawn.z = (from.z - az) * (1 - u) + (pb.z - bz) * u + oz;
            const [vx, vz] = bargeSpeed(lane, since(tb!));
            const [wx, wz] = bargeSpeed(lane, since(at));
            [drawn.vx, drawn.vz] = [drawn.vx + wx - vx, drawn.vz + wz - vz];
          }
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
      // A slot filled or emptied between the two (rover/vacant.ts): no way led from one to the other.
      const drawn = ra && rb && vacant(ra) === vacant(rb) ? mix(ra, rb, u) : { ...(rb ?? ra ?? r) };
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
    const p = lerp(prev, own, t);
    const at = riding();
    const r = at && rovers(clock + t * STEP, t)[at.rover];
    if (at && r && prev.mode === MODE.RIDE) {
      seat(p, r, at.seat);
    }
    return p;
  };

  return {
    you: (n, t = 0, role, all = new Map(), rank, perks, officer = false, trait) => {
      // In a ranked room the kit at his rank and bonuses, as the host's: his health, the weapons and
      // armour of a respawn, and its time. The officer's has more health (assassination/).
      const own = playerKit(role, world.def, ranked(rank), perks, trait);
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
        if (armed) {
          tide.live(own);
        }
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
      // The weak spots as the host has them; the inputs replayed below strike them again.
      takeWeak(world, s.sneak?.weak ?? s.revolt?.weak ?? eggsOf(s.caves));
      // And how far he is in the caves, which they move on again.
      takeCaves(world.caves, s.caves);
      settle(world);
      const me = s.players.find(p => p.id === id);
      if (!me) {
        return;
      }
      clock = timed ? clock : now;
      armed = !s.over;
      pending = pending.filter(i => !acked(i.seq, me.ack));
      const [was, wasK] = [car, carK];
      // In deathmatch and capture the flag the host puts him back (gun.ts step()), as he does the landing's defenders: a
      // respawn no live step predicts.
      const hosted = team >= FFA || !!world.camps || (!!s.assault && s.assault.attack !== team);
      if (hosted && own?.down && !me.down) {
        ev |= EV.RESPAWN;
      }
      own = state(me);
      prev = state(own);
      tide.reset(s.assault?.t, s.assault?.lanes);
      wind = s.boss && bossIn(s.boss.phase) === 'kazehime' ? s.boss.kaze : undefined;
      // A gun he holds, as the host's tick left it: its heat replayed with his inputs.
      const gk = s.assault?.guns.findIndex(g => g.gunner === id) ?? -1;
      const gun = s.assault?.guns[gk];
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
      eased = Math.max(0, Math.min(1, alpha));
      if (!own || !prev) {
        return undefined;
      }
      // Vehicle seats, knockdowns and locked animations keep their established interpolation.
      if (following || own.mode === MODE.RIDE || own.down || own.lock || post || still()) {
        return me(alpha);
      }
      const future = state(own);
      const { caves } = world;
      const far = caves && { ...caves };
      walk(future, onWire({ ...input, seq }));
      // A preview takes nothing he walks onto: the step itself will.
      takeCaves(caves, far);
      pass(future);
      // A respawn is a teleport, not a path for the camera to interpolate across the map.
      if (future.ev & EV.RESPAWN) {
        return state(own);
      }
      const t = Math.max(0, Math.min(1, alpha));
      const p = { ...own, ...mid(own, future, t), ...easeBow(own, future, t) };
      // On a barge, where it is drawn (tide.ts).
      const [dx, dz, dvx, dvz] = tide.shift(t);
      return { ...p, x: p.x + dx, z: p.z + dz, vx: p.vx + dvx, vz: p.vz + dvz };
    },

    others,
    landing,
    lamps,
    weak: () => world.weak ?? NO_WEAK,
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
