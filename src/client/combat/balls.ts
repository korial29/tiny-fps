// The plasma balls on screen. The own ones fly from the predicted shot at once, along the same
// line as the host's and stopped by the same walls; the host's copy of one only tells where it
// burst, when that is short of the wall (a body). The others' come from the snapshots and are
// drawn INTERP_DELAY in the past like the players, flying on at their speed (speedOf()) from the last place
// a snapshot gave. A ball is drawn from the muzzle that fired it and joins its true line in CATCH
// seconds. The katana's arcs of energy fly the same way, at ARC_SPEED, from the eye. A grenade of
// the rifle's launcher falls as it flies: the own one along the ticks the host's toss() gives it
// from the predicted launch, the others' on the arc of the last snapshot's place, direction and
// speed; it always ends in a burst. The flak shotgun's shards fly as the host's ricochet() bounces
// them, the own ones tick by tick from the shot as a grenade's arc, the others' from each snapshot:
// a bounce is where one turned. No DOM.
import { ARC_R } from '../../shared/constants/blade';
import {
  boltKind,
  DISK,
  DISK_RETURN,
  DISK_REACH,
  MISSILE_R,
  NADE,
  NADE_R,
} from '../../shared/constants/guns';
import { QUARREL } from '../../shared/crossbow/constants';
import { FLAK_PELLET, FLAK_SHARD } from '../../shared/flak/constants';
import { INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { ROCKET, VOLLEY } from '../../shared/rocket/constants';
import { bouncers, rocketOf, rockets } from '../../shared/rocket/shells';
import { gravity } from '../../shared/physics';
import { girthOf, tallOf } from '../../shared/survival/crawler/body';
import { pellets, shards } from '../../shared/flak/shells';
import { ricochet } from '../../shared/flak/bounce';
import {
  disk,
  launch,
  bombed,
  lob,
  lobbed,
  radiusOf,
  speedOf,
  stepOf,
  toss,
  wave,
} from '../../shared/plasma';
import type { Flying } from '../../shared/plasma';
import type { Ball, PlayerState } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import {
  GRAPPLE,
  HOOK,
  HOOKED,
  HOOK_BACK,
  HOOK_COOL,
  HOOK_FAST,
  TOW_OUT,
  arrowKind,
  chainKind,
} from '../../shared/ninja/constants';
import type { Orb } from '../beams';
import { QUARREL_TRAIL } from '../beams/constants';
import { arrived, far } from '../ninja/hooked';
import { along, extend } from './rocket';
import { dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';

/** Metres of slack round a body for onBody(): the wire keeps a ball's place to 1/32 m. */
const SLACK = 0.1;

/**
 * Whether the burst ball `b` burst on the body of `p`, both as the same snapshot has them: its
 * centre within the body's cylinder grown by the ball's radius. A hit the host counts but takes no
 * health for yet (a laser round, a vehicle's bolt) is seen this way.
 */
export const onBody = (
  b: Ball,
  p: Pick<
    PlayerState,
    'x' | 'y' | 'z' | 'mode' | 'crawler' | 'giant' | 'dread' | 'kaze' | 'shrine' | 'rise'
  >,
): boolean => {
  const r =
    girthOf(p) +
    (b.arc ? ARC_R : b.power === DISK || b.power === DISK_RETURN ? DISK_REACH : radiusOf(b)) +
    SLACK;
  return (
    b.burst &&
    (b.x - p.x) ** 2 + (b.z - p.z) ** 2 <= r * r &&
    b.y >= p.y - SLACK &&
    b.y <= p.y + tallOf(p) + SLACK
  );
};

/** Seconds a ball takes to come from the muzzle onto its line, and the metres of its trail. */
export const CATCH = 0.12;
export const TRAIL = 1.2;
/** How far from the wall the kusarigama's bite sparks, and from the hand its weight is in it (m). */
const [SPARK, HAND] = [0.25, 0.8];
/** A flak pellet's streak, metres: long, so that the double blast's cone reads at 150 m/s. */
export const PELLET_TRAIL = 4;

/** A ball in flight: at `o` at the time `t` (ms), going `d`, until `end`. */
interface Flight {
  own: boolean;
  by: number;
  /** The time it was fired, or first sent: it is not drawn before. */
  t0: number;
  o: Vec3;
  t: number;
  d: Vec3;
  /** Where it stops, once known (always for an own ball: the wall or the range), and whether it bursts there. */
  end?: Vec3;
  pop: boolean;
  /** The time, as drawn, by which it is over whatever its place says: the snapshot that ended it. */
  due: number;
  /** The muzzle it is drawn from, and the time it was first drawn. */
  from?: Vec3;
  born?: number;
  /** Its strength (Ball.power). */
  power: number;
  /** An arc of energy: the CUT that threw it (Ball.arc). */
  arc?: number;
  /** An own grenade or flak shard: its place at each tick from `t`, the last where it bursts. */
  path?: Vec3[];
  /** An own arrow, or rocket or grenade of the rocket launcher, still flown on along its `path` as it is drawn. */
  ahead?: Flying;
  /** Another's: the times (ms) and places the snapshots gave. */
  trace?: [number, Vec3][];
  /** An own flak shard's bounces: the tick of each and where, in order, till each is seen (sparks). */
  kinks?: [number, Vec3][];
  /** The own kusarigama's chain: `end` is a wall it holds on. */
  fast?: boolean;
  /** Another's grenade: its speed along `d` at `o`, m/s. */
  v?: number;
  /** A ship's missile: it flies straight, and bursts MISSILE_R wide. */
  missile?: boolean;
  /** A ninja's smoke bomb (Ball.smoke). */
  smoke?: boolean;
  returning?: boolean;
  /** The kusarigama's chain on a wall (HOOK_FAST): its bite has been seen. */
  bit?: boolean;
  /** The own chain has let go of a foe it pulled. */
  late?: boolean;
  /** The own chain off its wall before the host's word of it: it comes back on its own. */
  freed?: boolean;
}

/** A thing thrown that comes back: the Hunter's disc turning back and caught; the kusarigama's chain catching a foe, its sickle striking him as he arrives, and reeled in empty. */
export type ReturnCue = 'return' | 'catch' | 'hook' | 'cut' | 'rattle';

export interface Balls {
  /** The own player fired, or threw an arc with the katana: `p` is his state after the step, `now` the time of the step (ms). */
  fire(p: PlayerState, now: number, harpoon?: boolean, disc?: boolean): void;
  /** The own player fired the flak shotgun: one barrel's shards, or the pellets of both when `buck`. */
  flak(p: PlayerState, now: number, buck: boolean): void;
  /** The own player launched a volley of the rocket launcher: `volley` (VOLLEY) is what it was loaded with. */
  volley(p: PlayerState, now: number, volley?: number): void;
  /** The balls of a snapshot received at `now` (ms); `me` is the own id. */
  snapshot(balls: Ball[], me: number, now: number): void;
  /**
   * The balls to draw at `now` (ms) and the places where one burst since the last frame. `muzzle`
   * gives the muzzle of a player's gun, where a new ball is first drawn; `gold` whether a player's
   * balls are the Hunter's pistol's, drawn yellow, and `ninja` whether he is one: his grenades are
   * bombs.
   */
  frame(
    now: number,
    muzzle: (id: number) => Vec3 | undefined,
    discSound?: (kind: ReturnCue, at: Vec3) => void,
    gold?: (id: number) => boolean,
    ninja?: (id: number) => boolean,
  ): { orbs: Orb[]; bursts: Burst[] };
  /** The own ninja `id` has let go of his wall at `now` (ms): his chain comes back at once. */
  free(id: number, now: number): void;
  /** Where flak shards bounced as of the last frame(): the others' as their snapshots turned, the own as drawn. */
  bounced(): Vec3[];
}

/** A burst: where, the ball's power, a missile's width in grenades', and the way a ball (not a grenade or a missile) flew. */
/**
 * Where a ball burst, its power, a missile's width, its way, whether it was the Hunter's pistol's
 * (yellow), whether it was a ninja's smoke bomb, and for a flak pellet the muzzle it was drawn from:
 * its streak is left from there (Tracer.streak()).
 */
export type Burst = [Vec3, number, number?, Vec3?, boolean?, boolean?, Vec3?];

const at = (b: { x: number; y: number; z: number }): Vec3 => [b.x, b.y, b.z];
/**
 * The key of a ball the host sends: its shooter and id, and apart for a vehicle's bolts and
 * missiles, which a driver's bolt count names (room.ts) and could meet the number of a shot of his
 * own gun: one of those, in flight or spent, would hide it.
 */
export const keyOf = (b: Ball): number =>
  ((b.by << 8) | b.id) + (boltKind(b.power) || b.missile ? 1 << 16 : 0);

export const createBalls = (world: World): Balls => {
  const live = new Map<number, Flight>();
  /** Own balls that ended here before the host's word of their burst came: it is not drawn twice. */
  const spent = new Set<number>();
  /** Disk sound cues discovered in snapshots, played by frame where the audio system lives. */
  const discSounds: { kind: ReturnCue; at: Vec3; by: number }[] = [];
  /** Where flak shards bounced since the last frame: the others' as snapshots tell, the own as drawn. */
  let bounced: Vec3[] = [];
  /** The bounces the last frame() passed, for bounced(). */
  let passed: Vec3[] = [];

  /** An own ball `b` fired by `by` at `now`, flying straight to the wall it bursts on, as the host's fly() finds it. */
  const straight = (by: number, b: Flying, now: number, onto?: Vec3) => {
    const [o, d]: Vec3[] = [at(b), [b.dx, b.dy, b.dz]];
    const key = (by << 8) | b.id;
    const r = ray(world, o, d, b.left, radiusOf(b));
    // The kusarigama's chain flies on to the wall the throw catches (ninja/grapple.ts).
    const bite = b.power === HOOK ? onto : undefined;
    spent.delete(key);
    live.set(key, {
      own: true,
      by,
      t0: now,
      o,
      t: now,
      d,
      ...(b.power === DISK ? {} : { end: bite ?? (o.map((v, i) => v + d[i] * r) as Vec3) }),
      fast: !!bite,
      pop: b.power !== DISK && b.power !== HOOK && r < b.left,
      // The kusarigama's chain waits at its end for the host's word, never past its next throw.
      due: b.power === HOOK ? now + (HOOK_COOL / TICK_HZ) * 1000 : Infinity,
      power: b.power ?? 1,
      arc: b.arc,
    });
  };

  /** An own ball `b` fired by `by` at `now` whose path is flown on tick by tick as it is drawn (extend()). */
  const curved = (by: number, b: Flying, now: number) => {
    const [o, d]: Vec3[] = [at(b), [b.dx, b.dy, b.dz]];
    const key = (by << 8) | b.id;
    spent.delete(key);
    live.set(key, {
      own: true,
      by,
      t0: now,
      o,
      t: now,
      d,
      pop: true,
      due: Infinity,
      power: b.power!,
      path: [o],
      ahead: b,
    });
  };

  return {
    fire(p, now, harpoon = false, discShot = false) {
      const b =
        p.wield && !discShot
          ? wave(p)
          : discShot
            ? disk(p)
            : lobbed(p) || bombed(p)
              ? lob(p)
              : launch(p, 0, harpoon && !p.rifled && !p.sided);
      const [o, d]: Vec3[] = [at(b), [b.dx, b.dy, b.dz]];
      const key = (p.id << 8) | b.id;
      if (b.power === NADE) {
        // The whole arc, tick by tick as the host flies it, to the wall it bursts on.
        const path = [o];
        while (!b.burst) {
          toss(world, b, []);
          path.push(at(b));
        }
        spent.delete(key);
        live.set(key, {
          own: true,
          by: p.id,
          t0: now,
          o,
          t: now,
          d,
          pop: true,
          due: Infinity,
          power: NADE,
          smoke: b.smoke,
          path,
        });
        return;
      }
      if (arrowKind(b.power)) {
        // Its curve, flown on as it is drawn (extend()), as the host's loft().
        curved(p.id, b, now);
        return;
      }
      straight(p.id, b, now, p.tow === TOW_OUT ? [p.biteX!, p.biteY!, p.biteZ!] : undefined);
    },

    flak(p, now, buck) {
      if (buck) {
        pellets(p).forEach(b => straight(p.id, b, now));
        return;
      }
      for (const b of shards(p)) {
        // Its whole path, tick by tick as the host flies it, off the brushes it bounces on (no
        // body: one it bursts on the host tells).
        const [o, d]: Vec3[] = [at(b), [b.dx, b.dy, b.dz]];
        const [path, kinks]: [Vec3[], [number, Vec3][]] = [[o], []];
        const step = stepOf(b);
        while (!b.burst) {
          const n = b.bounces ?? 0;
          ricochet(world, b, step, []);
          path.push(at(b));
          if ((b.bounces ?? 0) > n) {
            kinks.push([path.length - 1, at(b)]);
          }
        }
        const key = (p.id << 8) | b.id;
        spent.delete(key);
        live.set(key, {
          own: true,
          by: p.id,
          t0: now,
          o,
          t: now,
          d,
          pop: true,
          due: Infinity,
          power: FLAK_SHARD,
          path,
          kinks,
        });
      }
    },

    volley(p, now, volley) {
      for (const b of (volley === VOLLEY.GRENADES ? bouncers : rockets)(p)) {
        if (b.power === ROCKET && !b.bundle) {
          straight(p.id, b, now);
          continue;
        }
        curved(p.id, b, now);
      }
    },

    snapshot(balls, me, now) {
      const keys = new Set<number>();
      for (const b of balls) {
        const key = keyOf(b);
        let f = live.get(key);
        keys.add(key);
        const chain = b.power === HOOKED || b.power === HOOK_BACK;
        const returning = b.returning || b.power === DISK_RETURN || chain;
        const own = b.by == me && (f?.own || spent.has(key));
        if (!f && !own) {
          live.set(
            key,
            (f = {
              own: false,
              by: b.by,
              t0: now,
              o: at(b),
              t: now,
              d: [0, 0, 0],
              pop: false,
              due: Infinity,
              power: b.power ?? 1,
              arc: b.arc,
              missile: b.missile,
              smoke: b.smoke,
              returning: false,
              ...((rocketOf(b) || arrowKind(b.power)) && { trace: [] }),
            }),
          );
        }
        if (f && returning && !f.returning) {
          const kind = !chain ? 'return' : b.power === HOOKED ? 'hook' : 'rattle';
          discSounds.push({ kind, at: at(b), by: b.by });
        }
        if (f?.power === HOOKED && b.power === HOOK_BACK) {
          discSounds.push({ kind: 'cut', at: at(b), by: b.by });
        }
        if (f?.returning && b.burst) {
          if (!chain) {
            discSounds.push({ kind: 'catch', at: at(b), by: b.by });
          }
          // Another's chain, seen late, is still on its way to the hand.
          f.returning = chain && !own;
        }
        if (own) {
          if (f && returning && !f.freed) {
            f.late ||= f.power === HOOKED && b.power === HOOK_BACK;
            [f.o, f.t, f.d, f.power, f.returning] = [
              at(b),
              now,
              [b.dx, b.dy, b.dz],
              chain ? b.power! : DISK_RETURN,
              true,
            ];
          }
          if (b.burst) {
            spent.delete(key);
            if (f?.path) {
              // It burst on a body, short of the wall: the arc is cut where it comes nearest.
              const gap = (q: Vec3) => Math.hypot(...q.map((c, i) => c - at(b)[i]));
              const n = f.path.reduce((m, q, i, l) => (gap(q) < gap(l[m]) ? i : m), 0);
              [f.path, f.ahead, f.pop] = [[...f.path.slice(0, n + 1), at(b)], undefined, true];
            } else if (f) {
              [f.end, f.pop] = [at(b), b.power !== DISK_RETURN && !chain];
              if (b.power === DISK_RETURN || chain) {
                f.due = now;
                f.returning = false;
              }
            }
          }
          continue;
        }
        if (!f) {
          continue;
        }
        f.trace?.push([now, at(b)]);
        if (b.burst) {
          [f.end, f.pop, f.due] = [at(b), !chain, now];
        } else if (b.power !== HOOK_FAST || f.power !== HOOK_FAST) {
          // Another's flak shard that turned since the last snapshot bounced off a brush.
          if (b.power === FLAK_SHARD && dot(f.d, f.d) > 0 && dot(f.d, [b.dx, b.dy, b.dz]) < 0.999) {
            bounced.push(at(b));
          }
          [f.o, f.t, f.d, f.v, f.power, f.returning] = [
            at(b),
            now,
            [b.dx, b.dy, b.dz],
            b.v,
            b.power ?? 1,
            returning,
          ];
        }
      }
      // A ball the host no longer sends without a burst has flown its range.
      for (const [key, f] of live) {
        if (!f.own && !keys.has(key) && f.due == Infinity) {
          f.due = now;
        }
      }
    },

    free(id, now) {
      for (const f of live.values()) {
        if (f.own && f.by === id && f.power === HOOK_FAST) {
          [f.t, f.power, f.returning, f.freed] = [now, HOOK_BACK, true, true];
          discSounds.push({ kind: 'rattle', at: f.o, by: id });
        }
      }
    },

    bounced: () => passed,

    frame(now, muzzle, discSound, gold, ninja) {
      const orbs: Orb[] = [];
      const bursts: Burst[] = [];
      const bounces = bounced;
      bounced = [];
      passed = bounces;
      for (const cue of discSounds.splice(0)) {
        // A foe let go of on the way is not struck.
        if (cue.kind !== 'cut' || arrived(cue.at, muzzle(cue.by))) {
          discSound?.(cue.kind, cue.at);
        }
      }
      for (const [key, f] of live) {
        const t = f.own ? now : now - INTERP_DELAY;
        const nade = f.power === NADE;
        if (f.fast && f.power === HOOK && far(f.end!, f.o) <= ((t - f.t) * speedOf(f)) / 1000) {
          // The own chain is at its wall: there till the host brings it back, or the longest pull is over.
          [f.o, f.t, f.end, f.power] = [f.end!, t, undefined, HOOK_FAST];
          f.due = now + ((GRAPPLE.most + GRAPPLE.hang) / TICK_HZ) * 1000;
        }
        const dt = (t - f.t) / 1000;
        const s = ((t - f.t) * speedOf(f)) / 1000;
        const tick = Math.max(0, dt * TICK_HZ);
        if (f.ahead && extend(world, f.ahead, f.path!, tick + 1)) {
          [f.pop, f.ahead] = [f.ahead.burst, undefined];
        }
        const last = f.path ? f.path.length - 1 : 0;
        // An own shard's bounces as it reaches them.
        while (f.kinks?.length && f.kinks[0][0] <= tick) {
          bounces.push(f.kinks.shift()![1]);
        }
        if (
          (f.path
            ? tick >= last
            : !nade &&
              !f.trace &&
              !f.returning &&
              f.power !== HOOK &&
              f.end &&
              s >= dot(f.end.map((v, i) => v - f.o[i]) as Vec3, f.d)) ||
          t >= f.due
        ) {
          if (f.pop) {
            const at = f.path ? f.path[last] : f.end!;
            // A missile's burst is MISSILE_R wide, as many times a grenade's.
            // A path's last leg is the way it flew into its burst.
            const way = f.path && last ? unit(sub(at, f.path[last - 1])) : f.d;
            bursts.push(
              f.missile
                ? [at, f.power, MISSILE_R / NADE_R]
                : f.power === NADE
                  ? f.smoke
                    ? [at, f.power, undefined, undefined, false, true]
                    : [at, f.power]
                  : f.path
                    ? [at, f.power, undefined, way]
                    : gold?.(f.by)
                      ? [at, f.power, undefined, f.d, true]
                      : f.power === FLAK_PELLET && f.from
                        ? [at, f.power, undefined, f.d, false, false, f.from]
                        : [at, f.power, undefined, f.d],
            );
          }
          if (f.own) {
            spent.add(key);
          }
          live.delete(key);
          continue;
        }
        if (t < f.t0) {
          // Not fired yet, as the others are drawn.
          continue;
        }
        // The kusarigama's chain stays at its end until it turns back.
        const go = f.power === HOOK && f.end ? Math.min(s, Math.hypot(...sub(f.end, f.o))) : s;
        let p = f.o.map(
          (v, i) => v + f.d[i] * (f.power === HOOK_FAST ? Math.min(go, 0) : go),
        ) as Vec3;
        if (f.power === HOOK_FAST && s >= 0 && !f.bit) {
          // Steel on the wall: a shard's sparks and ping.
          f.bit = true;
          // In front of the wall, which would hide half of its glow.
          bounces.push(f.o.map((v, i) => v - f.d[i] * SPARK) as Vec3);
        }
        let d = f.d;
        if (f.returning) {
          const target = muzzle(f.by);
          if (target) {
            const delta = target.map((v, i) => v - f.o[i]);
            const distance = Math.hypot(...delta) || 1;
            if (f.freed && s >= distance) {
              spent.add(key);
              live.delete(key);
              continue;
            }
            // Another's, seen late, is still on its way to where the host has it: not behind the hand.
            d = s < 0 ? f.d : (delta.map(v => v / distance) as Vec3);
            p = f.o.map((v, i) => v + d[i] * Math.min(distance, s)) as Vec3;
            if (chainKind(f.power)) {
              // The host reels it in to the eye: the last of the way goes to the hand.
              const k = Math.min(Math.max((2 * HAND - far(p, target)) / HAND, 0), 1);
              for (let i = 0; i < 3; i++) {
                p[i] += (target[i] - p[i]) * k;
              }
            }
          }
        }
        if (nade || f.path) {
          // Along its ticks, or down the arc gravity gives from the last snapshot.
          const [a, b] = f.path
            ? [f.path[Math.floor(tick)], f.path[Math.floor(tick) + 1]]
            : [f.o, f.o];
          const [k, v, g] = [tick % 1, f.v ?? 0, f.missile ? 0 : gravity(world)];
          const to: Vec3 = f.path
            ? (b.map((c, i) => c - a[i]) as Vec3)
            : [f.d[0] * v, f.d[1] * v - g * dt, f.d[2] * v];
          const n = Math.hypot(...to) || 1;
          d = to.map(c => c / n) as Vec3;
          p = f.path
            ? (a.map((c, i) => c + to[i] * k) as Vec3)
            : [
                f.o[0] + f.d[0] * v * dt,
                f.o[1] + f.d[1] * v * dt - 0.5 * g * dt * dt,
                f.o[2] + f.d[2] * v * dt,
              ];
        }
        if (f.trace) {
          [p, d] = along(f.trace, t);
        }
        f.born ??= now;
        // An arc leaves the eye, not a muzzle.
        f.from ??= (!f.arc && muzzle(f.by)) || p;
        // Eased out of the muzzle onto the line.
        const k = Math.min(1, (now - f.born) / 1000 / CATCH);
        const from = f.from;
        const q = p.map((v, i) => from[i] + (v - from[i]) * k * (2 - k)) as Vec3;
        orbs.push({
          p: q,
          d,
          tail: Math.min(
            f.power === FLAK_PELLET ? PELLET_TRAIL : f.power === QUARREL ? QUARREL_TRAIL : TRAIL,
            Math.hypot(...q.map((v, i) => v - from[i])),
          ),
          power: f.power,
          arc: f.arc,
          gold: !!gold?.(f.by),
          smoke: !!f.smoke,
          ...(rocketOf(f) && { key, own: f.own }),
          ...(nade && !f.smoke && !f.missile && ninja?.(f.by) && { bomb: true }),
          ...(chainKind(f.power) && {
            hand: muzzle(f.by) ?? from,
            by: f.by,
            late: f.late && arrived(f.o, muzzle(f.by)),
          }),
        });
      }
      return { orbs, bursts };
    },
  };
};
