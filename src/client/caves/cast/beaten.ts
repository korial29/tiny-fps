// What the guards' chief does as he gets away (docs/CAVES.md "He gets away"; guards/data/beaten.ts), from the scene's clock alone but for his
// own small life: the way of his body, his breath, his knee and his halberd's butt that stay where they came down, his face.
import { clamp } from '../../../shared/maths/clamp';
import { STAND } from '../../guards/data/carry';
import {
  AIR,
  BEATEN,
  FLICKERS,
  GROUND,
  HEAVES,
  KNEELS,
  LOOKS,
  PLANTS,
  POWER,
  SHAKES,
  WANDERS,
} from '../../guards/data/beaten';
import { LATE } from '../../guards/data/moves';
import { AT, along, flat, trackOf } from '../../guards/keys';
import type { Part } from '../../guards/stage';
import type { Vec3 } from '../../mesh';
import { drift } from '../../ready/life';
import { ease, span } from '../../shape/ease';
import { CHARGE, TURNS } from './escape.data';
import { defying } from './speech';
import { through } from './track';

const TRACK = trackOf(BEATEN, STAND);
const STOOD = flat(STAND);
const SEED = 523;

/** What no moment says of him at `t`, over his row `v` (guards/stage.ts). */
const lays = (t: number): NonNullable<Part['lays']> => {
  const planted = ease(span(t, ...PLANTS));
  const down = ease(span(t, ...KNEELS));
  const air = (late: number) => through(AIR, t - late)[0] - 0.4;
  return (own, v, collar, clock) => {
    own.square = ease(t / 0.2);
    own.stick = planted;
    own.kneel = down;
    [own.butt, own.knee, own.shin] = [GROUND.butt, GROUND.knee, GROUND.shin].map(
      a => [...a] as Vec3,
    );
    /** The number `j` of his row with no life of its own but `keeps` of it. */
    const still = (j: number, w: number, keeps = 0) => {
      const to = STOOD[j] + along(TRACK, j, t - 0.8 * LATE.way);
      v[j] += (to - v[j]) * w * (1 - keeps);
    };
    // Neither his feet nor his hands slide.
    const taken = ease(t / 0.4);
    for (let i = 0; i < 5; i++) {
      still(AT.left + i, taken);
      still(AT.right + i, taken);
    }
    still(AT.grip, planted);
    still(AT.grip + 1, planted);
    still(AT.way, planted, WANDERS);
    still(AT.way + 1, planted, WANDERS);
    const push = planted * (1 + SHAKES.push * ease((t - CHARGE) / 0.4));
    for (const i of [0, 1]) {
      v[AT.way + i] += push * SHAKES.by[i] * drift(clock, SEED + i, SHAKES.hz[i]);
    }
    const { chest, spine, head, hips, collar: up } = HEAVES;
    v[AT.chest + 1] -= chest[0] * air(chest[1]);
    v[AT.spine + 1] -= spine[0] * air(spine[1]);
    v[AT.head + 1] += head[0] * air(head[1]) * 0.4;
    v[AT.hips + 1] += hips[0] * air(hips[1]);
    collar[0] += up[0] * air(up[1]);
    collar[2] += up[2] * air(up[3]);
  };
};

/** The way he faces, `t` seconds after the last blow found him facing `from`, as he comes round to `to`: fast first, as he may be in his whirl. */
export const comesRound = (from: number, to: number, t: number): number =>
  to + Math.atan2(Math.sin(from - to), Math.cos(from - to)) * (1 - clamp(t / TURNS)) ** 2;

/** His part `t` seconds into the scene, his eyes on `watch` once he has raised them. */
export const beaten = (t: number, watch?: Vec3): Part => {
  const power = through(POWER, t)[0];
  return {
    track: TRACK,
    at: t,
    watch: t < LOOKS ? undefined : watch,
    acted: defying(t),
    power: clamp(power + (1 - power) * FLICKERS.by * drift(t, SEED + 9, FLICKERS.hz)),
    lays: lays(t),
  };
};
