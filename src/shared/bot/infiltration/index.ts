// What an infiltration's guard does (docs/INFILTRATION.md), from what he knows alone
// (infiltration/match.ts Watch): his round, a look at what he saw or heard, the fight and the search
// of an alarm; the officer at his post or in his shelter, his bodyguards beside him. The room asks
// it once a tick for each (room/infiltration.ts); bot/infiltration/goal.ts plays it.
import type { Pace } from '../../infiltration';
import {
  FLANK_R,
  FLANK_YAW,
  HALT_TICKS,
  LOOK_AT,
  LOOK_MAX,
  LOOK_SWEEP,
  LOOK_TICKS,
  ROUND_AT,
  ROUND_MAX,
  ROUND_STOP,
  ROUND_SWEEP,
  SEARCH_AFTER,
  SEARCH_AT,
  SEARCH_RINGS,
  SEARCH_TICKS,
  SEARCH_TURN,
  SWEEP_SLOW,
} from '../../infiltration/data';
import type { Sneak, Watch } from '../../infiltration/match';
import { ashore, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { forward } from '../../physics';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import { at, flat, toward } from '../geometry';

/** A guard's orders this tick. */
export interface GuardSight {
  /** Where he goes, and within how many metres of it he stands. */
  to: Vec3;
  near: number;
  /** He stands where he is. */
  halt?: boolean;
  /** Once there he does not take a step, a foe in sight or not: a sentry on his tower. */
  rooted?: boolean;
  /** Where he looks standing: absent, the way he already looks. */
  gaze?: number;
  pace: Pace;
  /** For the bot's view: 'round', 'look', 'chase', 'search', 'post', 'shelter', 'tower'. */
  why: string;
}

/** The floor nearest `v`, `v` itself with none near. */
const footing = (w: World, v: Vec3): Vec3 => ashore(navOf(w), w, v) ?? v;

/** The places beside `spot`, whose holder looks along `yaw`: a bodyguard each. */
export const flanksOf = (w: World, spot: Vec3, yaw: number): Vec3[] =>
  [FLANK_YAW, -FLANK_YAW].map(a => {
    const [fx, fz] = forward(yaw + a);
    return footing(w, [spot[0] + fx * FLANK_R, spot[1], spot[2] + fz * FLANK_R]);
  });

/** A look that sweeps `by` radians each side of `yaw`, slowly, each guard in his own time. */
const sweep = (yaw: number, by: number, t: number, g: Watch): number =>
  yaw + by * Math.sin(t / SWEEP_SLOW + g.id * 2);

/** Where `p` looks to see `v`: his own look when he stands on it. */
const facing = (p: PlayerState, v: Vec3): number =>
  flat(p.x, p.z, v[0], v[2]) < 0.5 ? p.yaw : toward(p.x, p.z, v[0], v[2]);

/** The officer and his bodyguards: at his post, in an alarm in his shelter; they turn to a noise and go to none. */
const keep = (sneak: Sneak, g: Watch, p: PlayerState): GuardSight => {
  const { draw, fort, flanks, alarm, ticks } = sneak;
  const spot: Vec3 = alarm ? fort.shelter : [draw.post[0], draw.post[1], draw.post[2]];
  const to = g.role === 'officer' ? spot : ((alarm ? flanks.shelter : flanks.post)[g.n] ?? spot);
  // Not while he has someone before his eyes.
  if (!alarm && !g.sees && g.place && ticks - g.since > HALT_TICKS + LOOK_TICKS) {
    g.place = undefined;
  }
  // In the calm the officer looks out from his post, his bodyguards each to his own side of it.
  const out = g.role === 'officer' ? 0 : g.n ? -FLANK_YAW / 2 : FLANK_YAW / 2;
  return {
    to,
    near: ROUND_AT,
    halt: !alarm && !!g.place,
    gaze: g.place ? facing(p, g.place) : sweep(draw.post[3] + out, ROUND_SWEEP, ticks, g),
    pace: alarm ? 'brisk' : 'walk',
    why: alarm ? 'shelter' : 'post',
  };
};

/** A searchlight's sentry: at his post beside the lamp, whatever he hears or sees; in an alarm he shoots from it. */
const tower = (sneak: Sneak, g: Watch, p: PlayerState): GuardSight => {
  const [x, y, z, yaw] = sneak.lamps[g.n].def.post;
  const t = sneak.ticks;
  // Not while he has someone before his eyes.
  if (!g.alert && !g.sees && g.place && t - g.since > HALT_TICKS + LOOK_TICKS) {
    g.place = undefined;
  }
  return {
    to: [x, y, z],
    near: ROUND_AT,
    rooted: true,
    gaze: g.place ? facing(p, g.place) : sweep(yaw, ROUND_SWEEP, t, g),
    pace: 'walk',
    why: 'tower',
  };
};

/** A guard on his round: from point to point, a stop at each, or his post of one point. */
const patrol = (sneak: Sneak, g: Watch, p: PlayerState): GuardSight => {
  const { rounds } = sneak.draw;
  const { points, yaw } = rounds[g.n % rounds.length];
  const t = sneak.ticks;
  let to = points[g.step % points.length];
  if (flat(p.x, p.z, to[0], to[2]) < ROUND_AT && Math.abs(p.y - to[1]) < 1.5) {
    if (g.stop <= 0) {
      [g.stop, g.facing] = [t + ROUND_STOP, points.length > 1 ? p.yaw : (yaw ?? p.yaw)];
    }
  } else if (g.stop >= 0) {
    // On his way: below zero, the tick he gives the point up at.
    g.stop = -(t + ROUND_MAX);
  }
  if (points.length > 1 && t >= Math.abs(g.stop)) {
    [g.step, g.stop] = [(g.step + 1) % points.length, 0];
    to = points[g.step];
  }
  return {
    to,
    near: ROUND_AT,
    gaze: sweep(g.facing, ROUND_SWEEP, t, g),
    pace: 'walk',
    why: 'round',
  };
};

/** A guard in doubt: he stops and turns to `place`, goes there, looks about, then goes back to his round. */
const inspect = (sneak: Sneak, g: Watch, p: PlayerState, place: Vec3): GuardSight => {
  const t = sneak.ticks;
  if (g.there < 0 && flat(p.x, p.z, place[0], place[2]) < LOOK_AT) {
    [g.there, g.facing] = [t, p.yaw];
  }
  if (t - g.since > LOOK_MAX || (g.there >= 0 && t - g.there > LOOK_TICKS)) {
    [g.place, g.stop] = [undefined, 0];
  }
  const halt = t - g.since < HALT_TICKS;
  return {
    to: place,
    near: LOOK_AT,
    halt: halt || g.there >= 0,
    gaze: g.there < 0 ? facing(p, place) : sweep(g.facing, LOOK_SWEEP, t, g),
    pace: 'brisk',
    why: 'look',
  };
};

/** A guard in an alarm who does not see the player: to the last place he was seen, then round it. */
const search = (sneak: Sneak, g: Watch, p: PlayerState, place: Vec3, w: World): GuardSight => {
  const t = sneak.ticks;
  if (!g.spot) {
    if (flat(p.x, p.z, place[0], place[2]) > SEARCH_AT && t - g.since < SEARCH_AFTER) {
      return { to: place, near: SEARCH_AT, gaze: facing(p, place), pace: 'run', why: 'search' };
    }
    g.till = 0;
  }
  if (!g.spot || t >= g.till) {
    const [fx, fz] = forward((g.id + g.k) * SEARCH_TURN);
    const r = SEARCH_RINGS[(g.id + g.k) % SEARCH_RINGS.length];
    g.spot = footing(w, [place[0] + fx * r, place[1], place[2] + fz * r]);
    [g.k, g.till, g.facing] = [
      g.k + 1,
      t + SEARCH_TICKS,
      toward(place[0], place[2], g.spot[0], g.spot[2]),
    ];
  }
  return {
    to: g.spot,
    near: ROUND_AT,
    gaze: sweep(g.facing, LOOK_SWEEP, t, g),
    pace: 'run',
    why: 'search',
  };
};

/** The orders of `g`, who stands where `p` says: what he does moves on with them. */
export const orderOf = (sneak: Sneak, g: Watch, p: PlayerState, w: World): GuardSight => {
  const o =
    g.role === 'sentry'
      ? tower(sneak, g, p)
      : g.role !== 'guard'
        ? keep(sneak, g, p)
        : !g.place
          ? patrol(sneak, g, p)
          : !g.alert
            ? inspect(sneak, g, p, g.place)
            : g.sees
              ? { to: g.place, near: 0, pace: 'run' as const, why: 'chase' }
              : search(sneak, g, p, g.place, w);
  g.pace = o.pace;
  return o;
};

/** Where `g` starts, and comes back after a fall off the map: the first point of his round, his post. */
export const startOf = (sneak: Sneak, g: Watch): { at: Vec3; yaw: number } => {
  const { post, rounds } = sneak.draw;
  if (g.role === 'sentry') {
    const [x, y, z, yaw] = sneak.lamps[g.n].def.post;
    return { at: [x, y, z], yaw };
  }
  if (g.role !== 'guard') {
    const spot = g.role === 'officer' ? undefined : sneak.flanks.post[g.n];
    return { at: spot ?? [post[0], post[1], post[2]], yaw: post[3] };
  }
  const { points, yaw } = rounds[g.n % rounds.length];
  const [a, b = a] = points;
  return { at: a, yaw: yaw ?? toward(a[0], a[2], b[0], b[2]) };
};

/** Whether `p` stands where `o` has him stand. */
export const stands = (o: GuardSight, p: PlayerState): boolean =>
  !!o.halt || (flat(p.x, p.z, o.to[0], o.to[2]) < o.near && Math.abs(at(p)[1] - o.to[1]) < 1.5);
