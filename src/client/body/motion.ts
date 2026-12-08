import { GLORY_TICKS } from '../../shared/constants/health';
import { STEP_H } from '../../shared/constants/core';
import { TAU } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { Floor } from '../gait/types';
import type { Vec3 } from '../mesh';
import { clamp } from '../../shared/maths/clamp';
import {
  BITE,
  BITE_BACK,
  BITE_STRIKE,
  PULL,
  TREAD_SWEEP_X,
  TREAD_SWEEP_Y,
  TREAD_SWEEP_Z,
  TREAD_X,
  TREAD_Y,
  TREAD_Z,
} from './data/motion';

// The names importers take from here.
export { CURLS, ROLLS, RATES, BITE } from './data/motion';

/** The floor under a player standing at height `y`: the first top within a step above or below it. */
export const floorOf =
  (world: World, y: number): Floor =>
  (x, z) => {
    const d = ray(world, [x, y + STEP_H, z], [0, -1, 0], 2 * STEP_H);
    return d > 0 && d < 2 * STEP_H ? y + STEP_H - d : y;
  };

/**
 * The weapon is put away through every parkour move (the user, 2026-12-08: a wall-run, a hang
 * and a climb, a big drop's roll and its hard landing; a wall jump is a wall-run's end), unless
 * the rail gun's bolt is going out; a swimmer's hands are free. In the first person and the
 * third, eased out of the hand and back (body/update.ts, soldier/animate.ts).
 */
export const stowed = (p: PlayerState): boolean =>
  ((p.mode == MODE.WALLRUN ||
    p.mode == MODE.HANG ||
    p.mode == MODE.CLIMB ||
    p.mode == MODE.ROLL ||
    p.mode == MODE.HARD) &&
    !p.zapping) ||
  p.mode == MODE.SWIM;

/** A closed Catmull-Rom curve through `keys` at phase `u`: it never stops at a key. */
export const loop = (keys: number[], u: number): number => {
  const n = keys.length;
  const x = u * n;
  const i = Math.floor(x) % n;
  const t = x - Math.floor(x);
  const [k0, k1, k2, k3] = [-1, 0, 1, 2].map(d => keys[(i + d + n) % n]);
  return (
    0.5 *
    (2 * k1 +
      (k2 - k0) * t +
      (2 * k0 - 5 * k1 + 4 * k2 - k3) * t * t +
      (3 * k1 - k0 - 3 * k2 + k3) * t * t * t)
  );
};
/** The hand at phase `u` along PULL; `m` of the way from treading water (each hand sculling in turn) to it. */
export const strokeHand = (u: number, sd: number, m: number): Vec3 => {
  const o = sd > 0 ? 0 : 0.5;
  const tread: Vec3 = [
    TREAD_X + TREAD_SWEEP_X * Math.sin(TAU * (u + o)),
    TREAD_Y + TREAD_SWEEP_Y * Math.cos(TAU * (u + o)),
    TREAD_Z + TREAD_SWEEP_Z * Math.sin(TAU * (u + o + 0.25)),
  ];
  return tread.map(
    (v, j) =>
      v +
      (loop(
        PULL.map(k => k[j]),
        u,
      ) -
        v) *
        m,
  ) as Vec3;
};

/**
 * The bite of a glory kill (the user, 2026-11-16, after DOOM 2016) at `lock` ticks left of its
 * GLORY_TICKS: once on him (feast.ts) the head drawn slowly back as the claws hold the prey, then
 * driven down into him; the neck's turn for menace().
 */
export const devour = (lock: number): number => {
  const e = GLORY_TICKS - lock;
  const k = (a: number, b: number) => clamp((e - a) / (b - a));
  const back = k(BITE[0], BITE[1]);
  return -BITE_BACK * back * back * (3 - 2 * back) + BITE_STRIKE * k(BITE[1], BITE[2]);
};
