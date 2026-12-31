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
  /** Metres from the eye, and where it stands: a unit direction over the ground, x and z. */
  away: number;
  dx: number;
  dz: number;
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
  const power = next() ** 2;
  const away = STRIKE.far + (STRIKE.near - STRIKE.far) * power;
  const a = (next() * 2 - 1) * STRIKE.arc;
  return {
    id,
    at,
    heard: at + away / SOUND_SPEED,
    away,
    dx: -Math.cos(a),
    dz: Math.sin(a),
    power,
    seed: next(),
  };
};

/** The strike whose light may show at `now` (s): the current slot's. */
export const strikeAt = (now: number) => strikeOf(Math.floor(now / STRIKE.slot));

/** The light of `s` at `now` (s), 0 to 1 before its power: two strokes that die away. */
export const flashOf = (s: Strike, now: number) => {
  const t = now - s.at;
  const pulse = (u: number) => (u < 0 ? 0 : Math.exp(-u / STRIKE.decay));
  return Math.min(1, pulse(t) + STRIKE.second * pulse(t - STRIKE.again));
};
