// The Dreadnought's servos: each channel of its stance chased by a spring of its own, which passes its mark
// and comes back; what knocks it (a foot, a shot, a hit) is a push on their speeds.
import { sway } from '../../gait/spring';
import { drift } from '../../dictator/acts/life';
import { CATCH, IDLE, LOOSE, SCAN, SERVOS } from './data';
import { KEYS } from './stance';
import type { Bits, Key, Stance } from './stance';

/** Each channel's place and its speed, side by side. */
export type Servos = number[];
const AT = Object.fromEntries(KEYS.map((k, i) => [k, 2 * i])) as Record<Key, number>;

export const servos = (b: Stance): Servos => KEYS.flatMap(k => [b[k], 0]);

/** Pushes them by `k` of `by` (a second). */
export const kick = (s: Servos, by: Bits, k = 1): void => {
  for (const c in by) {
    s[AT[c as Key] + 1] += by[c as Key]! * k;
  }
};

/** `s` chasing `to`, `dt` seconds on, `loose` 0 to 1 (CORE). */
export const chase = (s: Servos, to: Stance, dt: number, loose: number): Stance => {
  const o = {} as Stance;
  const [w, z] = LOOSE.map(k => 1 + loose * (k - 1));
  for (const k of KEYS) {
    const [stiff, damping] = SERVOS[k];
    o[k] = sway(s, AT[k], to[k], stiff * w, dt, damping * z);
  }
  return o;
};

/** The joints that catch (data.ts CATCH): what each was last sent to, by `held`, till there is enough to make up. */
export const caught = (held: Bits, to: Stance): Stance => {
  const o = { ...to };
  for (const [k, gap] of CATCH) {
    const was = held[k];
    if (was === undefined || Math.abs(to[k] - was) > gap) {
      held[k] = to[k];
    }
    o[k] = held[k]!;
  }
  return o;
};

/** A look of its head at `t`, degrees to its left: held, then quickly on to the next, never even. */
export const scan = (t: number, far = SCAN.far): number => {
  const at = t / SCAN.every;
  const look = (n: number) => far * drift(n * 1.9, 51, 1);
  const n = Math.floor(at);
  // The moment it goes on within its turn is its own.
  const go = 0.3 + 0.25 * drift(n * 2.3, 52, 1);
  const u = Math.max(0, Math.min(1, (at - n - go) / 0.14));
  return look(n) + (look(n + 1) - look(n)) * u * u * (3 - 2 * u) + 1.2 * drift(t, 53, 0.7);
};

/** The engine in every joint of it at its clock `T`, `k` strong: laid on where the servos are, not chased. */
export const tremor = (T: number, k: number): Bits => {
  const s = (c: number, hz: number) =>
    k *
    IDLE.shake *
    (Math.sin(2 * Math.PI * (hz * T + 0.37 * c)) * (0.7 + 0.5 * drift(T, 60 + c, 0.9)) +
      0.6 * Math.sin(2 * Math.PI * (hz * 1.618 * T + 0.71 * c)));
  return {
    ...{ py: s(0, 9.3) * (IDLE.heave / IDLE.shake), pp: 0.5 * s(1, 7.1), pr: 0.6 * s(2, 8.3) },
    ...{ hp: s(3, 9.3), hr: 0.8 * s(4, 7.7), nx: 1.6 * s(5, 11.3), ny: s(6, 10.1) },
    ...{ rx: 0.7 * s(7, 8.9), ex: 1.4 * s(8, 9.7), lx: 0.8 * s(9, 8.1), fx: 1.2 * s(10, 10.7) },
    ...{ wx: 1.5 * s(11, 9.1), kr: 1.4 * s(12, 12.1), kl: 1.6 * s(13, 11.7) },
    ...{ dr: 2.2 * s(14, 13.3), dl: 2.6 * s(15, 12.7), vr: 3 * s(16, 13.9), vl: 3.4 * s(17, 13.1) },
  };
};

/** What moves in it while it does nothing: its weight from one leg to the other, its fist, its racks, its vents; `T` its clock, `k` how much. */
export const idle = (T: number, core: boolean): Bits => {
  // Slow, and something quicker over it, of its own.
  const n = (c: number, by: number, rate: number) =>
    by * (0.8 * drift(T, c, rate) + 0.55 * drift(T, c + 0.5, 3.1 * rate));
  const q = core ? 1.6 : 1;
  const lean = drift(T, 20, 0.23 * q) + 0.3 * drift(T, 45, 0.71);
  const lag = drift(T - 0.35, 20, 0.23 * q);
  // The fist shuts, a finger after the other, and opens.
  const grip = (late: number, c: number) =>
    26 * Math.max(0, drift(T - late, 21, 0.42 * q)) + n(c, 4, 0.8);
  return {
    ...{
      px: 0.07 * lean,
      py: -0.018 * Math.abs(lean) + n(22, 0.01, 0.6),
      pr: 1.1 * lag,
      pp: n(23, 0.8, 0.4),
    },
    ...{
      hp: n(24, 1.4, 0.37 * q),
      hr: -1.3 * drift(T - 0.6, 20, 0.23 * q),
      hy: n(25, 4, 0.31 * q),
    },
    ...{ nx: n(26, 3, 0.5) - 1.2 * lean, ny: scan(T * (core ? 1.5 : 1)) },
    ...{
      rx: n(27, 2.4, 0.43),
      ry: n(28, 2, 0.4),
      rz: n(29, 1.8, 0.29),
      ex: n(30, 5, 0.36 * q),
      ey: n(31, 2, 0.4),
    },
    ...{
      lx: n(32, 3.4, 0.38),
      ly: n(33, 2.6, 0.33),
      lz: n(34, 2.4, 0.31),
      fx: n(35, 6.5, 0.45 * q),
      fy: n(36, 2, 0.4),
    },
    ...{ wx: n(37, 5, 0.6), wt: n(38, 26, 0.34 * q) },
    ...{
      fa: grip(0, 46),
      fb: grip(0.12, 47),
      fc: grip(0.21, 48),
      ta: 1.1 * grip(0.08, 49),
      tb: 1.1 * grip(0.24, 50),
      tc: 1.1 * grip(0.3, 51),
    },
    ...{
      kr: n(39, 2.6, 0.27),
      kl: n(40, 2.9, 0.33),
      dr: 1.5 + n(41, 1.5, 0.8),
      dl: 1.5 + n(42, 2, 0.7),
    },
    ...{ vr: n(43, 3, 0.7), vl: n(44, 3.4, 0.6) },
  };
};

/** CORE's fits: now and then a joint of it jerks and shakes, 0 to 1 and back, by the channel `c`. */
export const fit = (T: number, c: number): number => {
  const every = 1.9 + 0.31 * c;
  const n = Math.floor(T / every);
  const at = T - (n + 0.3 + 0.28 * drift(n * 1.7, 70 + c, 1)) * every;
  return at < 0 || at > 0.5
    ? 0
    : Math.exp(-7 * at) * Math.cos(38 * at) * (0.4 + 0.9 * Math.abs(drift(n, 90 + c, 1)));
};
