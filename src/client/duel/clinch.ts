// A saber lock as drawn (docs/WEAPON.md "Saber locks"): what one of the two keeps from frame to frame
// while the blades are crossed. Both read the same presses, so each one's blade is where the other's
// meets it. Pure.
import { LOCK_GAP, LOCK_LEAD, LOCK_TICKS } from '../../shared/constants/blade';
import { TICK_HZ } from '../../shared/constants/core';
import { sabering } from '../../shared/gun';
import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';

/** A damped spring: where it is and how fast it goes. */
export type Spring = [number, number];

/** A foot: where it is planted on the floor plane, where it steps from, and the seconds into the step (-1: planted). */
export interface Foot {
  x: number;
  z: number;
  fx: number;
  fz: number;
  t: number;
}

export interface Clinch {
  /** How much of the struggle's pose is on, 0 to 1, and whether the two are locked now. */
  w: number;
  on: boolean;
  /** Seconds into the lock, the same for both. */
  t: number;
  /** Which of the two he is: their shared sways go to the right of one and to the left of the other. */
  side: number;
  /** The way to the foe on the floor plane, and how far he really is, metres. */
  way: [number, number];
  gap: number;
  /** Whether the foe is the own player, seen from his eyes: he alone then comes all the way (near.ts). */
  whole?: boolean;
  /** The two's mean size to a man's (the Hunter's is 1.2): they stand further apart and cross higher. */
  size: number;
  /** How much higher than him the foe stands, metres. */
  rise: number;
  /** The presses seen so far, his and the foe's, and how far he is ahead, -1 to 1, eased. */
  mine: number;
  his: number;
  lead: number;
  /** Where the blades cross, ahead of the middle, metres: the presses knock it on and back. */
  cross: Spring;
  /** His own body after the blades, one joint after the other: the hips, the chest, the head (1: driving, -1: driven back). */
  hips: Spring;
  chest: Spring;
  head: Spring;
  /** His hits counted so far, and the seconds since he won it (WON and over: not winning). */
  hits: number;
  won: number;
  /** His feet, left then right: none in his own view. */
  feet: Foot[];
}

/** Seconds the winner's blade takes to go through, and the share of a cut down it starts at: the blades are up already. */
const [WON, FROM] = [0.5, 0.36];

export const newClinch = (): Clinch => ({
  ...{
    w: 0,
    on: false,
    t: 0,
    side: 1,
    way: [0, -1],
    gap: 0,
    size: 1,
    rise: 0,
    mine: 0,
    his: 0,
    lead: 0,
  },
  ...{ cross: [0, 0], hips: [0, 0], chest: [0, 0], head: [0, 0] },
  ...{ hits: 0, won: WON, feet: [] },
});

/** How far apart the two are drawn while their blades are locked, metres: chest to chest over them, as the rules bring them. */
export const CLOSE_IN = LOCK_GAP;
/** How far past the middle the one LOCK_LEAD presses ahead drives the blades, and what a press adds to their speed (metres, m/s). */
const DRIVE = 0.15;
const HEAVE = 1.1;
/** What a press adds to the speed of the hips that drive it, and takes from the foe's. */
const LUNGE = [7, -5];
/** How fast the pose comes on and goes, a second. */
const [IN, OUT] = [9, 5];
/** The longest step of a spring (s): a slow frame is cut up. */
const STEP = 1 / 120;

export const smooth = (x: number) => x * x * (3 - 2 * x);

/** The presses `a` is ahead of `b`, both wrapped at 256. */
export const ahead = (a = 0, b = 0): number => ((a - b + 384) & 255) - 128;

/** `s` goes toward `to` for `dt` seconds, at `hz` a second, damped by `z` (under 1 it overshoots). */
export const spring = (s: Spring, to: number, hz: number, z: number, dt: number) => {
  const w = 2 * Math.PI * hz;
  const n = Math.ceil(Math.min(dt, 0.1) / STEP);
  for (let i = 0; i < n; i++) {
    const h = Math.min(dt, 0.1) / n;
    s[1] += (w * w * (to - s[0]) - 2 * z * w * s[1]) * h;
    s[0] += s[1] * h;
  }
};

/** Moves `c` on by `dt` for the player `p`, his foe `f` when he is seen: the blades and the body go with the presses of both. */
export const struggle = (
  c: Clinch,
  p: PlayerState,
  f: PlayerState | undefined,
  dt: number,
  size = 1,
) => {
  const was = c.on;
  c.on = sabering(p) && !!p.wield && !p.down && !!f;
  c.w = Math.min(Math.max(c.w + dt * (c.on ? IN : -OUT), 0), 1);
  if (c.on && f) {
    const e = (LOCK_TICKS - Math.max(p.lock ?? 0, f.lock ?? 0)) / TICK_HZ;
    const [dx, dz] = [f.x - p.x, f.z - p.z];
    const d = Math.hypot(dx, dz);
    c.way = d > 1e-3 ? [dx / d, dz / d] : [-Math.sin(p.yaw), -Math.cos(p.yaw)];
    [c.gap, c.rise] = [d, Math.min(Math.max(f.y - p.y, -0.5), 0.5)];
    c.size = size;
    const [mine, his] = [p.pushes ?? 0, f.pushes ?? 0];
    if (was) {
      c.t = Math.min(Math.max(c.t + dt, e - 0.05), e + 0.05);
      const [a, b] = [+(mine !== c.mine), +(his !== c.his)];
      c.cross[1] += HEAVE * (a - b);
      c.hips[1] += LUNGE[0] * a + LUNGE[1] * b;
    } else {
      // The blades have just met: both are thrown into them.
      c.t = e;
      c.side = p.id < f.id ? 1 : -1;
      c.lead = 0;
      c.cross = [0, 0];
      c.hips = [-0.4, 9];
      c.chest = [-0.6, 0];
      c.head = [-0.6, 0];
    }
    [c.mine, c.his] = [mine, his];
    const to = Math.min(Math.max(ahead(mine, his) / LOCK_LEAD, -1), 1);
    c.lead += (to - c.lead) * (1 - Math.exp(-dt * 5));
    c.hits = p.hits;
  } else {
    // The host counts the winner a hit as it parts them.
    c.won = p.down || p.stun || p.swing ? WON : was && p.hits !== c.hits ? 0 : c.won + dt;
    c.lead *= Math.exp(-dt * 4);
  }
  if (c.w > 0) {
    spring(c.cross, DRIVE * c.lead, 3.4, 0.45, dt);
    spring(c.hips, c.lead, 2.6, 0.5, dt);
    spring(c.chest, c.hips[0], 3.2, 0.45, dt);
    spring(c.head, c.chest[0], 3.6, 0.45, dt);
  }
};

/** How far the winner's blade is through the cut down that breaks the foe's guard, -1 when it is not. */
export const breaking = (c: Clinch): number =>
  !c.on && c.won < WON ? FROM + ((1 - FROM) * c.won) / WON : -1;

/** How high over the feet the blades cross, metres. */
export const HEIGHT = 1.55;
/** How far apart the two blades' middles are where they cross: a blade's thickness. */
const THICK = 0.012;

/**
 * Where the blades cross, from his feet, the two CLOSE_IN apart, and the way his own katana points:
 * up and leaning to his left, as the foe's does to his, so that they make an X; over toward the foe
 * as he drives him back. They sway, and shake with the strain.
 */
export const crossing = (c: Clinch): { at: Vec3; dir: Vec3 } => {
  const { t, side, way } = c;
  const x = side * (0.045 * Math.sin(t * 2.3) + 0.025 * Math.sin(t * 5.1 + 1));
  const y = 0.03 * Math.sin(t * 3.1 + 2) + 0.004 * Math.sin(t * 61);
  const z = side * (0.02 * Math.sin(t * 2.9) + 0.005 * Math.sin(t * 73));
  const f = (CLOSE_IN * c.size) / 2 + c.cross[0] + z;
  const back = f - THICK / 2;
  // To his right on the floor plane.
  const [rx, rz] = [-way[1], way[0]];
  const tilt = -0.56 - 0.1 * Math.sin(t * 1.7) - 0.01 * Math.sin(t * 67);
  const over = 0.3 + 1.2 * (c.cross[0] + z);
  const [s, u] = [Math.sin(tilt), Math.cos(tilt)];
  const n = Math.hypot(1, over);
  return {
    at: [
      way[0] * back + rx * x,
      HEIGHT * (0.75 + 0.25 * c.size) + c.rise / 2 + y,
      way[1] * back + rz * x,
    ],
    dir: [(rx * s + way[0] * over) / n, u / n, (rz * s + way[1] * over) / n],
  };
};
