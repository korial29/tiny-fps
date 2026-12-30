// The rocket launcher's volleys on screen: the own ones flown as the host flies them, the others'
// drawn between the places the snapshots gave. No DOM.
import { RECOIL } from '../../shared/constants/guns';
import { soar } from '../../shared/rocket/flight';
import { arrowKind } from '../../shared/ninja/constants';
import { loft } from '../../shared/plasma';
import type { Flying } from '../../shared/plasma';
import { ROCKET_BLAST, ROCKET_LOAD, ROCKET_TUBES } from '../../shared/rocket/constants';
import type { PlayerState } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { Audio } from '../sfx/audio';
import type { Tracer } from '../beams';
import type { Effects } from '../play/effects';
import { HEARD } from '../fauna/types';
import type { Vec3 } from '../mesh';
import { SOUND } from '../sfx/sounds';
import { arms } from '../weapons/kit';

/** The pitch a volley throws the look up by (radians), and the own view's shake (Effects.fire()). */
export const ROCKET_KICK = 2 * RECOIL;
export const ROCKET_SHAKE = 3;

/**
 * Flies the own arrow, rocket or grenade `b` on along `path`, a place a tick, to the tick `n` at least.
 * True once it is over: burst, or out of range.
 */
export const extend = (world: World, b: Flying, path: Vec3[], n: number): boolean => {
  while (!b.burst && b.left > 0 && path.length <= n) {
    (arrowKind(b.power) ? loft : soar)(world, b, []);
    path.push([b.x, b.y, b.z]);
  }
  return b.burst || b.left <= 0;
};

/** Where another's was at `t` (ms), and the way it went, from the places `trace` the snapshots gave. */
export const along = (trace: [number, Vec3][], t: number): [at: Vec3, d: Vec3] => {
  while (trace.length > 2 && trace[1][0] <= t) {
    trace.shift();
  }
  const [a, b] = [trace[0], trace[1] ?? trace[0]];
  const k = b[0] > a[0] ? Math.min(Math.max((t - a[0]) / (b[0] - a[0]), 0), 1) : 0;
  const to = b[1].map((c, i) => c - a[1][i]);
  const n = Math.hypot(...to);
  return [
    a[1].map((c, i) => c + to[i] * k) as Vec3,
    n ? (to.map(c => c / n) as Vec3) : ([0, 1, 0] as Vec3),
  ];
};

/** A volley leaves the barrels at `from` along `d`, heard at `at` (the own when not given): their flash and smoke, and the rockets' whoosh. */
export const launched = (
  tracer: Pick<Tracer, 'rockets'>,
  audio: Pick<Audio, 'play'>,
  from: Vec3,
  d: Vec3,
  rate: number,
  at?: Vec3,
) => {
  tracer.rockets.launch(from, d, !at);
  audio.play(SOUND.ROCKET_LAUNCH, at, at ? 0 : -3, rate);
};

type Drum = Pick<PlayerState, 'rocketed' | 'rockets' | 'tubes' | 'loading'>;
/** How far the drum of `p` is through a load, 0 to 1; -1 when it loads nothing (as cycle.ts draws it). */
const load = (p: Drum) =>
  p.rocketed && p.loading && p.rockets && (p.tubes ?? 0) < Math.min(p.rockets, ROCKET_TUBES)
    ? 1 - p.loading / ROCKET_LOAD
    : -1;

/**
 * What the launcher's drum is heard doing between two frames of a player, at `at` (the own when not
 * given): turning as a load starts, the clunk of the rocket rammed home as it is seen to be, and of
 * the first one at the press.
 */
export const loads = (audio: Pick<Audio, 'play'>, was: Drum, now: Drum, at?: Vec3) => {
  if (!was.rocketed || !now.rocketed) {
    return;
  }
  const [a, b] = [load(was), load(now)];
  const tubes = now.tubes ?? 0;
  if (b >= 0 && (a < 0 || b < a)) {
    audio.play(SOUND.ROCKET_TURN, at, at ? -8 : -9);
  }
  const { home } = arms.LOAD_STEPS;
  if ((b >= home && a < home) || (tubes === 1 && !was.tubes)) {
    // Each a little higher than the last: the drum filling is heard.
    audio.play(SOUND.ROCKET_LOAD, at, at ? -4 : -5, 0.94 + 0.025 * tubes);
  }
};

/** The launcher's grenades that bounced, each as loud as it struck. */
export const ticked = (
  tracer: Pick<Tracer, 'rockets'>,
  audio: Pick<Audio, 'play'>,
  rate: () => number,
) => {
  for (const [at, hard] of tracer.rockets.bounced().slice(0, 3)) {
    audio.play(SOUND.ROCKET_BOUNCE, at, Math.min(0, -14 + 1.3 * hard), rate());
  }
};

/** Metres a rocket's or a launcher's grenade's soot goes round it (marks/). */
const ROCKET_SOOT = 1.9;
/** Metres a fireball's middle is kept off what it burst on. */
const CLEAR = 0.85;
/** `at` moved off the faces near it, so that no wall or floor cuts the ball in two. */
export const clear = (world: World, at: Vec3): Vec3 => {
  const p: Vec3 = [...at];
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      const d: Vec3 = [0, 0, 0];
      d[i] = s;
      p[i] -= s * (CLEAR - ray(world, at, d, CLEAR));
    }
  }
  return p;
};

/**
 * A rocket or a grenade burst at `at`: its fireball, a deep blast, and the own player `me` shaken near
 * it. The `nth` of its volley in the same frame is heard lower: a full drum is not six times as loud.
 */
export const exploded = (
  world: World,
  tracer: Pick<Tracer, 'rockets' | 'marks' | 'stir'>,
  audio: Pick<Audio, 'play'>,
  fx: Pick<Effects, 'quake'>,
  at: Vec3,
  me: PlayerState | undefined,
  nth: number,
  rate: number,
) => {
  tracer.rockets.explode(clear(world, at));
  tracer.marks?.boom(at, ROCKET_SOOT);
  tracer.stir?.(...at, HEARD.boom);
  audio.play(SOUND.ROCKET_BLAST, at, -5 * nth, rate);
  const d = me ? Math.hypot(at[0] - me.x, at[1] - me.y - 1, at[2] - me.z) : Infinity;
  fx.quake(Math.max(0, 1 - d / (3 * ROCKET_BLAST)));
};
