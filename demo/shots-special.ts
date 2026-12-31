// The special attacks of the guards' chief (src/client/guards/specials/), told by the page's clock before each frame: what is left of them
// standing where a camera has it (Fly.special), or one played whole by the chief himself (Fly.duel) at the rule's own moments, places and
// speeds (shared/caves/chief/). A tree from before them draws nothing.
import type * as Bursts from '../src/client/guards/specials/bursts';
import type * as Clock from '../src/client/guards/specials/clock';
import type * as Lights from '../src/client/guards/specials/lights';
import type { Light } from '../src/client/render/lights';
import { CRESCENT, SLAM, SPECIAL, WHIRL } from '../src/shared/caves/chief/data';
import {
  RING_TICKS,
  blowsOf,
  crescentAt,
  flightOf,
  landed,
  leftTo,
  lengthOf,
  ringAt,
} from '../src/shared/caves/chief/state';
import type { Duel } from '../src/shared/caves/chief/state';
import type { CavesWire } from '../src/shared/caves/state';
import { OPEN_KNOCK, OPEN_TICKS } from '../src/shared/constants/blade';
import { DOWN_TICKS } from '../src/shared/constants/guns';
import { felled } from '../src/shared/gun';
import { FALL } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import type { Fly } from './shots-types';

const [clock] = Object.values(
  import.meta.glob<typeof Clock>('../src/client/guards/specials/clock.ts', { eager: true }),
);
const [bursts] = Object.values(
  import.meta.glob<typeof Bursts>('../src/client/guards/specials/bursts.ts', { eager: true }),
);
const [lights] = Object.values(
  import.meta.glob<typeof Lights>('../src/client/guards/specials/lights.ts', { eager: true }),
);
const NONE: Duel = { hp: 1, of: 1, act: 0, t: 0, low: false, rings: [], blades: [] };

/** The caves as a snapshot of the fight has them: no ship before he is down. */
export const fought = { scene: -1, gone: [] as readonly number[], came: 0 } as CavesWire;

/** The tick at which his first crescent, sent back from `far` metres off, is on him. */
const backOn = (far: number): number =>
  CRESCENT.warn +
  Math.ceil((far * 60) / CRESCENT.v) +
  Math.ceil(((far - 0.4) * 60) / (CRESCENT.v * CRESCENT.back));
/** He stumbles off a parry `n` ticks ago, as physics/state.ts stumble() and the ground's friction have him; or, `down`, is put down. */
const struck = (p: PlayerState, n: number, down: boolean): void => {
  const [dx, dz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  if (down) {
    Object.assign(p, { hp: 0, wield: false, down: Math.max(1, DOWN_TICKS - n) });
    p.fell = felled(FALL.STRUCK, dx, dz);
    return;
  }
  const v = Math.max(0, OPEN_KNOCK - 0.2 * n);
  const gone = ((OPEN_KNOCK + v) / 2) * Math.min(n, OPEN_KNOCK / 0.2) * (1 / 60);
  Object.assign(p, {
    stun: Math.max(0, OPEN_TICKS - n),
    zap: n < OPEN_TICKS,
    vx: dx * v,
    vz: dz * v,
  });
  Object.assign(p, { x: p.x + dx * gone, z: p.z + dz * gone });
};

/** The duel `t` ticks into the special; moves the chief `p` as it has him. */
const played = (
  { act, low = false, foe: [fx, fz], parry }: NonNullable<Fly['duel']>,
  p: PlayerState,
  home: PlayerState,
  t: number,
): Duel => {
  const on = t >= 0 && t < lengthOf(act, low);
  const d: Duel = { ...NONE, rings: [], blades: [], act: on ? act : 0, t: on ? t : 0, low };
  const { x, y, z } = home;
  const yaw = Math.atan2(-(fx - x), -(fz - z));
  Object.assign(p, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, ground: true });
  if (act === SPECIAL.WHIRL) {
    const gone = Math.max(0, Math.min(WHIRL.ticks, t - WHIRL.warn)) / 60;
    // He gathers speed, then turns at full speed.
    const w = Math.max(0, Math.min(t, WHIRL.warn));
    const turned = (WHIRL.spin * (w * w)) / (2 * WHIRL.warn * 60) + WHIRL.spin * gone;
    // At a man who backed off before him.
    const over = Math.max(0, t - WHIRL.warn - WHIRL.ticks);
    const lands = landed(over, leftTo(yaw + turned, yaw));
    const [vx, vz] = [-Math.sin(yaw) * WHIRL.pace, -Math.cos(yaw) * WHIRL.pace];
    const goes = gone > 0 && gone < WHIRL.ticks / 60;
    Object.assign(p, { x: x + vx * gone, z: z + vz * gone, yaw: yaw + turned + (over && lands) });
    Object.assign(p, goes ? { vx, vz } : {});
    return d;
  }
  if (act === SPECIAL.SLAM) {
    // His leap: up at 7 m/s, down at the blow.
    const s = (t - SLAM.warn) / 60;
    const h = 7 * s - 10 * s * s;
    if (s > 0 && h > 0) {
      Object.assign(p, { y: y + h, vy: 7 - 20 * s, ground: false });
    }
    d.rings = blowsOf(act, low)
      .filter(b => t >= b && t - b < RING_TICKS)
      .map(b => ({ ...ringAt({ x, y, z }), t: t - b }));
    return d;
  }
  const far = Math.hypot(fx - x, fz - z);
  const met = Math.ceil((far * 60) / CRESCENT.v);
  const home2 = Math.ceil(((far - 0.4) * 60) / (CRESCENT.v * CRESCENT.back));
  for (const b of blowsOf(act, low)) {
    const n = t - b;
    if (n >= 0 && n < (parry ? met : flightOf(false))) {
      d.blades.push({ ...crescentAt({ x, y, z }, yaw), t: n });
    } else if (parry && n >= met && n - met < home2) {
      d.blades.push({ ...crescentAt({ x: fx, y, z: fz }, yaw + Math.PI, true), t: n - met });
    }
  }
  return d;
};

const homes = new WeakMap<PlayerState, PlayerState>();
let was = Infinity;

/** Tells this frame's, `s` seconds after the reset and `dt` after the last. */
export const specialTold = (
  { special, duel }: Fly,
  chief: PlayerState | undefined,
  s: number,
  dt: number,
): void => {
  if (!clock) {
    return;
  }
  // From the reset, afresh.
  if (s < was) {
    clock.tellDuel(undefined, 0);
    bursts?.bursts.forEach(b => (b.t = Infinity));
  }
  was = s;
  const t = Math.round(60 * s);
  if (special) {
    const on = <T extends { t: number }>(all: readonly T[] = []) =>
      all.map(r => ({ ...r, t: r.t + t }));
    clock.tellDuel({ ...NONE, rings: on(special.rings), blades: on(special.blades) }, dt);
  } else if (duel && chief) {
    const home = homes.get(chief) ?? { ...chief };
    homes.set(chief, home);
    const at = t + (duel.from ?? 0);
    const { act, foe, parry, dies = Infinity } = duel;
    const back =
      parry && act === SPECIAL.CRESCENT
        ? backOn(Math.hypot(foe[0] - home.x, foe[1] - home.z))
        : Infinity;
    const [d, off] = [
      played(duel, chief, home, act === SPECIAL.WHIRL ? Math.min(at, dies) : at),
      at - Math.min(back, dies),
    ];
    if (off >= 0) {
      // Out of it at once, as the room has it.
      struck(chief, off, dies <= back);
      [d.act, d.t] = [0, 0];
    } else {
      Object.assign(chief, { stun: 0, zap: false, down: 0, hp: home.hp, wield: home.wield });
    }
    clock.tellDuel(dies < Infinity && off >= 0 ? undefined : d, dt);
  }
};
/** The lights of what was told. */
export const specialLit = ({ special, duel }: Fly): readonly Light[] =>
  (special || duel) && lights ? lights.specialLights() : [];
