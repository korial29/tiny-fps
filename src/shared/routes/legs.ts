// The routes of the maps as lists of legs, flown with the real physics by the tests
// (test/routes.ts) and by the bots (bot/movement.ts). A route is written once for red's half,
// outbound (a spawn to the centre line) and inbound (the centre line to the flag); the blue half's
// are their mirror images across the map's centre line, so a whole way across is `out` then the
// mirror of `in`.

// The legs a route is made of, and how one is steered in the air: the tests' pilot (test/routes.ts)
// and the bots' (bot/movement.ts) ask the same functions for the keys of each step.
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';

export type P = [x: number, z: number];

/**
 * One leg of a route, ending standing on a roof `y` metres up:
 * - `go`: run (or walk) to a point, with a dash on the floor at its first step when `dash`, no
 *   fight on the way when `rush`;
 * - `leap`: run to `at`, jump there and steer for `to`, forward held until it stands (a ledge
 *   caught on the way is climbed). `dash` and `double` are the steps after the jump (after the
 *   wall-run ends, when `run`; after the last kick, with `kicks`) at which to dash forward and to
 *   jump again;
 * - `slide`: run to `from`, then toward `to`, crouched between `c` metres along the way;
 * - `hang`: come to `at`, beside an edge, and stop; back off the edge looking away from `to`, catch
 *   it with the hands and hang; then let go, or (`vault`) turn and jump off it toward `to`;
 * - `climb`: the xenomorph's, run to `at` at a wall's foot, take hold of the wall facing `to` over
 *   its top and climb it, then up onto the top (nav's climbs, never a route's).
 */
export type Leg =
  | {
      k: 'go';
      to: P;
      y: number;
      sprint: boolean;
      dash?: boolean;
      /**
       * A generated map's route run (gen/): the bot running it does not stop to fight, as on a
       * leap's run-up (bot/movement.ts). Never on a hand-made map's legs (the user, 2026-12-16:
       * generated conquest maps only).
       */
      rush?: boolean;
      /**
       * A corner of a jump's run-up: the bots' nav flies it within the jump's link, from the
       * link's start, instead of walking the mesh to it (nav/build.ts links()). The mesh's
       * rectangles are not each other's mirror on HIGHLINE, so a link that starts at the corner
       * would be reached by unlike ways from the two ends (2026-12-20).
       */
      bend?: boolean;
    }
  | {
      k: 'leap';
      at: P;
      to: P;
      y: number;
      dash?: number;
      double?: number;
      run?: boolean;
      sprint: boolean;
      /** In the air, forward or back so as to come down on `to`, a stone or a ledge: the bots' (bot.ts). */
      land?: boolean;
      /**
       * The wall-runs of the leap that are kicked off, in order: the n-th after `kicks[n]` steps
       * of it (0: at once). Between two facing walls each kick lands on the other: a zigzag.
       */
      kicks?: number[];
      /** With `kicks`: the point steered for until the last kick, `to` after it (a run along a wall the landing is not ahead of). */
      via?: P;
    }
  | { k: 'slide'; from: P; to: P; c: [number, number]; y: number }
  | { k: 'hang'; at: P; to: P; y: number; vault: boolean }
  | { k: 'climb'; at: P; to: P; y: number };

export type Leap = Extract<Leg, { k: 'leap' }>;
export type Hang = Extract<Leg, { k: 'hang' }>;

export const go = (x: number, z: number, y: number, sprint = true, dash = false): Leg => ({
  k: 'go',
  to: [x, z],
  y,
  sprint,
  ...(dash ? { dash } : {}),
});

/** A corner of a jump's run-up, flown with the jump (Leg.bend). */
export const bend = (x: number, z: number, y: number): Leg => ({
  k: 'go',
  to: [x, z],
  y,
  sprint: true,
  bend: true,
});

export const leap = (
  at: P,
  to: P,
  y: number,
  o: Partial<Omit<Leap, 'k' | 'at' | 'to' | 'y'>> = {},
): Leg => ({ k: 'leap', at, to, y, sprint: true, ...o });

export const slide = (from: P, to: P, c: [number, number], y: number): Leg => ({
  k: 'slide',
  from,
  to,
  c,
  y,
});

export const hang = (at: P, to: P, y: number, vault = true): Leg => ({
  k: 'hang',
  at,
  to,
  y,
  vault,
});

export const climbOf = (at: P, to: P, y: number): Leg => ({ k: 'climb', at, to, y });

/** The mirror image of a leg across z = zed / 2. */
export const mirror = (l: Leg, zed: number): Leg => {
  const f = ([x, z]: P): P => [x, zed - z];
  return l.k === 'go'
    ? { ...l, to: f(l.to) }
    : l.k === 'leap'
      ? { ...l, at: f(l.at), to: f(l.to), ...(l.via ? { via: f(l.via) } : {}) }
      : l.k === 'slide'
        ? { ...l, from: f(l.from), to: f(l.to) }
        : { ...l, at: f(l.at), to: f(l.to) };
};

/**
 * The same legs with no dash, double jump, wall-run, kick, slide or hang: plain runs and jumps (a
 * slide is run standing, a hang walked off).
 */
export const plain = (legs: Leg[]): Leg[] =>
  legs.map(l =>
    l.k === 'leap'
      ? { ...l, dash: undefined, double: undefined, run: false, kicks: undefined, via: undefined }
      : l.k === 'slide' || l.k === 'hang'
        ? go(l.to[0], l.to[1], l.y)
        : { ...l, dash: undefined },
  );

/** Yaw that faces from (x0, z0) toward (x1, z1): yaw 0 looks toward -z. */
const toward = (x0: number, z0: number, x1: number, z1: number): number =>
  Math.atan2(-(x1 - x0), -(z1 - z0));

// ---------------------------------------------------------------------------------------------
// A leap in the air.

/** Where a leap is: steps since the take-off (-1 before it), its wall-runs and its kicks. */
export interface Air {
  k: number;
  /** Whether a wall-run came, and the step the first one ended. */
  ran: boolean;
  ended: number;
  /** The kicks done, and the step of the last one. */
  kicked: number;
  last: number;
}

export const air = (): Air => ({ k: -1, ran: false, ended: -1, kicked: 0, last: -1 });

/** The point a leap steers for now: `via` until its kicks are done, then `to`. */
export const aim = (l: Leap, f: Air): P =>
  l.via && f.kicked < (l.kicks?.length ?? 0) ? l.via : l.to;

/**
 * One step of a leap after its take-off: whether to press the jump (a kick off a wall, the second
 * jump) and the dash, and `n`, the step the leap's `dash` and `double` are counted on.
 */
export const airborne = (
  l: Leap,
  f: Air,
  p: PlayerState,
): { jump: boolean; dash: boolean; n: number } => {
  f.k++;
  let kick = false;
  if (p.mode === MODE.WALLRUN) {
    f.ran = true;
    if (l.kicks && f.kicked < l.kicks.length && p.t === l.kicks[f.kicked]) {
      f.kicked++;
      f.last = f.k;
      kick = true;
    }
  } else if (f.ran && f.ended < 0) {
    f.ended = f.k;
  }
  const n = l.kicks
    ? f.kicked === l.kicks.length
      ? f.k - f.last
      : -1
    : l.run
      ? f.ended < 0
        ? -1
        : f.k - f.ended
      : f.k;
  return { jump: kick || n === l.double, dash: n === l.dash, n };
};

// ---------------------------------------------------------------------------------------------
// A hang from an edge.

/** Steps a body hangs before it lets go or vaults, and the step of the hang it turns round at. */
const HELD = 8;
const TURN = 4;
/** Metres a second under which a body is standing: it backs off the edge from rest. */
const STILL = 0.5;
/** Metres from `at` that are there, and the speed it comes at: SLOW a second of the way left, CREEP at least, a walk at most. */
const THERE = 0.25;
const SLOW = 2;
const CREEP = 1.5;
const WALK = 6;

/** Where a hang is: whether the body came to `at`, stood still there, left the floor, and the steps it has hung (-1 before). */
export interface Hold {
  there: boolean;
  still: boolean;
  off: boolean;
  hung: number;
}

export const hold = (): Hold => ({ there: false, still: false, off: false, hung: -1 });

/**
 * One step of a hang: its keys and yaw. The body comes to `at` slowing down, on a floor or in the
 * air (down a stair it brakes so as not to run past the edge), stops, backs off the edge crouched
 * (a crouched body goes slowly, and stays close to the face), holds forward in the air so the
 * hands catch the edge, hangs, then lets go or turns and vaults. Over when `f.off` and it stands
 * again.
 */
export const hanging = (l: Hang, f: Hold, p: PlayerState): { keys: number; yaw: number } => {
  const back = toward(l.to[0], l.to[1], l.at[0], l.at[1]);
  const out = toward(p.x, p.z, l.to[0], l.to[1]);
  if (p.mode === MODE.HANG) {
    f.off = true;
    f.hung++;
    return {
      keys: f.hung === HELD ? (l.vault ? KEY.JUMP : KEY.BACK) : 0,
      yaw: l.vault && f.hung >= TURN ? out : back,
    };
  }
  if (f.hung >= 0) {
    // Let go: straight down. Vaulted: forward toward the landing while it is ahead.
    const far = Math.hypot(l.to[0] - p.x, l.to[1] - p.z) > 0.5;
    return l.vault ? { keys: far ? KEY.FORWARD : 0, yaw: out } : { keys: 0, yaw: back };
  }
  if (!f.there) {
    const [dx, dz] = [l.at[0] - p.x, l.at[1] - p.z];
    const d = Math.hypot(dx, dz);
    if (d >= THERE || !p.ground) {
      const v = (p.vx * dx + p.vz * dz) / (d || 1);
      const want = Math.min(WALK, Math.max(CREEP, SLOW * d));
      return {
        keys: v < want - STILL ? KEY.FORWARD : v > want + STILL ? KEY.BACK : 0,
        yaw: toward(p.x, p.z, l.at[0], l.at[1]),
      };
    }
    f.there = true;
  }
  if (p.ground) {
    f.still ||= Math.hypot(p.vx, p.vz) < STILL;
    return { keys: f.still ? KEY.BACK | KEY.CROUCH : 0, yaw: back };
  }
  f.off = true;
  return { keys: KEY.FORWARD, yaw: back };
};
