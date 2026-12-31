// The storm's lightning as a pure function of the client's clock in seconds (performance.now() / 1000, the
// renderer's T): the picture and the thunder read the same strikes without telling each other. No DOM.
import { rng } from '../../shared/maths/rng';
import { SOUND_SPEED, STRIKE } from './data';

export interface Strike {
  /** Its slot's number: tells one strike from the next. */
  id: number;
  /** Seconds, on the client's clock, of its first stroke and of its thunder's arrival. */
  at: number;
  heard: number;
  /** Metres from the eye, and where it stands: a unit direction over the ground, x and z; of one `ahead`, only once placed(). */
  away: number;
  dx: number;
  dz: number;
  /** Whether it stands where the player looks as it fires: placed() says where. */
  ahead: boolean;
  /** 0 far to 1 near: how bright and how loud. */
  power: number;
  /** In [0, 1): the shape of its bolt, the take of its thunder. */
  seed: number;
}

/** The strike of slot `id`, if it has one. */
export const strikeOf = (id: number): Strike | undefined => {
  const next = rng(Math.imul(id, 0x9e3779b1));
  if (next() >= STRIKE.chance) {
    return undefined;
  }
  const at = id * STRIKE.slot + next() * STRIKE.spread;
  const near = next();
  const a = next() * 2 * Math.PI;
  const seed = next();
  const ahead = next() < STRIKE.ahead;
  const [from, to] = STRIKE.close;
  const away = ahead
    ? to + (from - to) * near
    : STRIKE.far + (STRIKE.near - STRIKE.far) * near ** 2;
  return {
    id,
    at,
    heard: at + away / SOUND_SPEED,
    away,
    dx: Math.cos(a),
    dz: Math.sin(a),
    ahead,
    power: (STRIKE.far - away) / (STRIKE.far - STRIKE.near),
    seed,
  };
};

/** The strike whose light may show at `now` (s): the current slot's. */
export const strikeAt = (now: number) => strikeOf(Math.floor(now / STRIKE.slot));

/** The last strikes placed ahead, by id: where each stands. */
const held = new Map<number, readonly [dx: number, dz: number]>();
const HELD = 4;

/**
 * `s` where it stands for good. One ahead takes its place by `look`, the unit direction [x, z] over the ground the
 * player looks along, on the first call for its id: the renderer's, as its first stroke fires. Any later call, the
 * thunder's among them, gets that same place whatever its `look`.
 */
export const placed = (s: Strike, look: readonly [number, number]): Strike => {
  if (!s.ahead) {
    return s;
  }
  let to = held.get(s.id);
  if (!to) {
    const a = (s.seed * 2 - 1) * STRIKE.aside;
    const [c, n] = [Math.cos(a), Math.sin(a)];
    to = [look[0] * c - look[1] * n, look[0] * n + look[1] * c];
    held.set(s.id, to);
    if (held.size > HELD) {
      held.delete(held.keys().next().value!);
    }
  }
  return { ...s, dx: to[0], dz: to[1] };
};

/** Forgets every place: the clock went back, as the shots page's does from one camera to the next. */
export const unplace = () => held.clear();

/** The light of `s` at `now` (s), 0 to 1 before its power: two strokes that die away. */
export const flashOf = (s: Strike, now: number) => {
  const t = now - s.at;
  const pulse = (u: number) => (u < 0 ? 0 : Math.exp(-u / STRIKE.decay));
  return Math.min(1, pulse(t) + STRIKE.second * pulse(t - STRIKE.again));
};
